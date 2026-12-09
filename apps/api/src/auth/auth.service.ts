import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  async register(input: RegisterDto) {
    const email = input.email.trim().toLowerCase();
    const passwordHash = await argon2.hash(input.password, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    try {
      const user = await this.prisma.user.create({
        data: {
          email,
          passwordHash,
          displayName: input.displayName.trim(),
          profile: { create: {} },
        },
        select: { id: true, email: true, displayName: true, createdAt: true },
      });
      return { user };
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
  }

  async login(input: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: input.email.trim().toLowerCase() } });
    if (!user || user.status !== 'ACTIVE' || !(await argon2.verify(user.passwordHash, input.password))) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }
    return this.issueSession(user.id, user.email, user.displayName);
  }

  async refresh(rawToken: string) {
    const tokenHash = this.hashToken(rawToken);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, email: true, displayName: true, status: true } } },
    });
    if (!session || session.revokedAt || session.expiresAt <= new Date() || session.user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Refresh token is invalid or expired.');
    }

    const next = await this.prisma.$transaction(async (tx) => {
      const revoked = await tx.session.updateMany({
        where: { id: session.id, revokedAt: null, expiresAt: { gt: new Date() } },
        data: { revokedAt: new Date() },
      });
      if (revoked.count !== 1) throw new UnauthorizedException('Refresh token has already been used.');
      const rawNext = randomBytes(48).toString('base64url');
      await tx.session.create({
        data: {
          userId: session.userId,
          tokenHash: this.hashToken(rawNext),
          expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
        },
      });
      return rawNext;
    });

    const accessToken = await this.jwt.signAsync({ sub: session.user.id, email: session.user.email });
    return {
      accessToken,
      refreshToken: next,
      tokenType: 'Bearer',
      accessTokenExpiresIn: '10m',
      refreshTokenExpiresIn: '30d',
      user: { id: session.user.id, email: session.user.email, displayName: session.user.displayName },
    };
  }

  async logout(rawToken: string) {
    await this.prisma.session.updateMany({
      where: { tokenHash: this.hashToken(rawToken), revokedAt: null },
      data: { revokedAt: new Date() },
    });
    return { success: true };
  }

  async getProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, displayName: true, createdAt: true, profile: true },
    });
    if (!user) throw new UnauthorizedException();
    return user;
  }

  private async issueSession(userId: string, email: string, displayName: string) {
    const rawRefreshToken = randomBytes(48).toString('base64url');
    await this.prisma.session.create({
      data: {
        userId,
        tokenHash: this.hashToken(rawRefreshToken),
        expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
      },
    });
    const accessToken = await this.jwt.signAsync({ sub: userId, email });
    return {
      accessToken,
      refreshToken: rawRefreshToken,
      tokenType: 'Bearer',
      accessTokenExpiresIn: '10m',
      refreshTokenExpiresIn: '30d',
      user: { id: userId, email, displayName },
    };
  }

  private hashToken(token: string) {
    return createHash('sha256').update(token).digest('hex');
  }
}
