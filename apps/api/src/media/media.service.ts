import { BadGatewayException, Injectable, InternalServerErrorException, NotFoundException, UnsupportedMediaTypeException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { extname } from 'node:path';
import { PrismaService } from '../prisma/prisma.service';
type UploadedMedia = { originalname: string; mimetype: string; size: number; buffer: Buffer };
const ALLOWED = new Set(['image/jpeg','image/png','image/webp','image/gif','audio/mpeg','audio/mp4','audio/aac','audio/wav','audio/ogg','video/mp4','video/webm','application/pdf']);
const MAX_BYTES = 50 * 1024 * 1024;
@Injectable()
export class MediaService {
  private readonly baseUrl: string;
  private readonly key: string;
  private readonly bucket: string;
  private readonly ttl: number;
  constructor(private readonly config: ConfigService, private readonly prisma: PrismaService) {
    this.baseUrl = this.config.getOrThrow<string>('SUPABASE_URL').replace(/\/$/, '');
    this.key = this.config.getOrThrow<string>('SUPABASE_SERVICE_ROLE_KEY');
    this.bucket = this.config.get<string>('SUPABASE_STORAGE_BUCKET') ?? 'ofoq-media-private';
    this.ttl = Number(this.config.get<string>('SUPABASE_SIGNED_URL_TTL_SECONDS') ?? 3600);
    if (!Number.isInteger(this.ttl) || this.ttl < 60 || this.ttl > 604800) {
      throw new InternalServerErrorException('Signed URL TTL must be between 60 and 604800 seconds.');
    }
  }
  async upload(userId: string, file: UploadedMedia) {
    if (!ALLOWED.has(file.mimetype)) throw new UnsupportedMediaTypeException('This file type is not allowed.');
    if (file.size > MAX_BYTES) throw new UnsupportedMediaTypeException('Maximum upload size is 50 MB.');
    const suffix = extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '').slice(0, 12);
    const path = userId + '/' + randomUUID() + suffix;
    const url = this.objectUrl(path);
    const uploaded = await fetch(url, {
      method: 'POST',
      headers: { apikey: this.key, Authorization: 'Bearer ' + this.key, 'Content-Type': file.mimetype, 'x-upsert': 'false' },
      body: file.buffer,
    });
    if (!uploaded.ok) throw new BadGatewayException('Supabase Storage rejected the upload.');
    try {
      const asset = await this.prisma.mediaAsset.create({
        data: { userId, bucket: this.bucket, objectPath: path, originalName: file.originalname.slice(0,255), mimeType: file.mimetype, sizeBytes: file.size },
        select: { id: true, originalName: true, mimeType: true, sizeBytes: true, createdAt: true },
      });
      return { ...asset, url: '/api/v1/media/' + asset.id + '/url' };
    } catch {
      await fetch(url, { method: 'DELETE', headers: { apikey: this.key, Authorization: 'Bearer ' + this.key } }).catch(() => undefined);
      throw new InternalServerErrorException('Media metadata could not be saved; storage rollback was attempted.');
    }
  }
  async createSignedUrl(userId: string, id: string) {
    const asset = await this.prisma.mediaAsset.findFirst({ where: { id, userId }, select: { bucket: true, objectPath: true } });
    if (!asset) throw new NotFoundException('Media asset not found.');
    const path = asset.objectPath.split('/').map(encodeURIComponent).join('/');
    const response = await fetch(this.baseUrl + '/storage/v1/object/sign/' + encodeURIComponent(asset.bucket) + '/' + path, {
      method: 'POST',
      headers: { apikey: this.key, Authorization: 'Bearer ' + this.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ expiresIn: this.ttl }),
    });
    if (!response.ok) throw new BadGatewayException('Could not create a temporary media link.');
    const result = await response.json() as { signedURL?: string };
    if (!result.signedURL) throw new BadGatewayException('Storage returned an invalid signed link.');
    return { url: new URL(result.signedURL, this.baseUrl).toString(), expiresIn: this.ttl };
  }
  private objectUrl(path: string) {
    return this.baseUrl + '/storage/v1/object/' + encodeURIComponent(this.bucket) + '/' + path.split('/').map(encodeURIComponent).join('/');
  }
}
