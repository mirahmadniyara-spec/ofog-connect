import { BadRequestException, Controller, Get, Param, Post, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { MediaService } from './media.service';
type AuthenticatedRequest = Request & { user: { userId: string } };
type UploadedMedia = { originalname: string; mimetype: string; size: number; buffer: Buffer };
@UseGuards(AuthGuard('jwt'))
@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}
  @Post('upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 50 * 1024 * 1024 } }))
  upload(@Req() req: AuthenticatedRequest, @UploadedFile() file?: UploadedMedia) {
    if (!file) throw new BadRequestException('A file field named "file" is required.');
    return this.media.upload(req.user.userId, file);
  }
  @Get(':id/url')
  signedUrl(@Req() req: AuthenticatedRequest, @Param('id') id: string) {
    return this.media.createSignedUrl(req.user.userId, id);
  }
}
