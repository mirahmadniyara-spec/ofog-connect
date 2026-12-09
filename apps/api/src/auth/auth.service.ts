import { ConflictException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from './mail.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;
const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000;
const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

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
      const token = randomBytes(32).toString('base64url');
      await this.prisma.emailVerificationToken.create({
        data: { userId: user.id, tokenHash: this.hashToken(token), expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS) },
      });
      try {
        await this.mail.sendVerification(user.email, user.displayName, token);
        return { message: 'Account created. Check your email and verify the address before signing in.' };
      } catch {
        return { message: 'Account created, but email delivery could not be confirmed. Configure email delivery and request a new verification link.' };
      }
    } catch (error) {
      if (typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002') {
        throw new ConflictException('An account with this email already exists.');
      }
      throw error;
    }
  }

  async verifyEmail(token: string) {
    const record = await this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash: this.hashToken(token) },
      select: { id: true, userId: true, expiresAt: true },
    });
    if (!record || record.expiresAt <= new Date()) throw new UnauthorizedException('Verification link is invalid or expired.');
    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.emailVerificationToken.deleteMany({
        where: { id: record.id, expiresAt: { gt: new Date() } },
      });
      if (consumed.count !== 1) throw new UnauthorizedException('Verification link is invalid or expired.');
      await tx.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } });
      await tx.emailVerificationToken.deleteMany({ where: { userId: record.userId } });
    });
    return { success: true, message: 'Email address verified. You can now sign in.' };
  }

  async resendVerification(emailInput: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email }, select: { id: true, email: true, displayName: true, emailVerifiedAt: true, status: true } });
    if (user && !user.emailVerifiedAt && user.status === 'ACTIVE') {
      const token = randomBytes(32).toString('base64url');
      await this.prisma.$transaction(async (tx) => {
        await tx.emailVerificationToken.deleteMany({ where: { userId: user.id } });
        await tx.emailVerificationToken.create({
          data: { userId: user.id, tokenHash: this.hashToken(token), expiresAt: new Date(Date.now() + EMAIL_VERIFY_TTL_MS) },
        });
      });
      await this.mail.sendVerification(user.email, user.displayName, token);
    }
    return { message: 'If the account exists and needs verification, a verification email will be sent.' };
  }

  async requestPasswordReset(emailInput: string) {
    const email = emailInput.trim().toLowerCase();
    const user = await this.prisma.user.findUnique({ where: { email }, select: { id: true, email: true, displayName: true, status: true } });
    if (user && user.status === 'ACTIVE') {
      const token = randomBytes(32).toString('base64url');
      await this.prisma.$transaction(async (tx) => {
        await tx.passwordResetToken.deleteMany({ where: { userId: user.id } });
        await tx.passwordResetToken.create({
          data: { userId: user.id, tokenHash: this.hashToken(token), expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS) },
        });
      });
      await this.mail.sendPasswordReset(user.email, user.displayName, token);
    }
    return { message: 'If an active account exists for this address, password reset instructions will be sent.' };
  }

  async resetPassword(token: string, newPassword: string) {
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: this.hashToken(token) },
      select: { id: true, userId: true, expiresAt: true },
    });
    if (!record || record.expiresAt <= new Date()) throw new UnauthorizedException('Password reset link is invalid or expired.');
    const passwordHash = await argon2.hash(newPassword, {
      type: argon2.argon2id,
      memoryCost: 19456,
      timeCost: 2,
      parallelism: 1,
    });
    await this.prisma.$transaction(async (tx) => {
      const consumed = await tx.passwordResetToken.deleteMany({
        where: { id: record.id, expiresAt: { gt: new Date() } },
      });
      if (consumed.count !== 1) throw new UnauthorizedException('Password reset link is invalid or expired.');
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      await tx.passwordResetToken.deleteMany({ where: { userId: record.userId } });
      await tx.session.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } });
    });
    return { success: true, message: 'Password changed. Please sign in again.' };
  }

  async login(input: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: input.email.trim().toLowerCase() } });
    if (!user || user.status !== 'ACTIVE' || !(await argon2.verify(user.passwordHash, input.password))) {
      throw new UnauthorizedException('Email or password is incorrect.');
    }
    if (!user.emailVerifiedAt) throw new UnauthorizedException('Please verify your email before signing in.');
    return this.issueSession(user.id, user.email, user.displayName);
  }

  async refresh(rawToken: string) {
    const tokenHash = this.hashToken(rawToken);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: { user: { select: { id: true, email: true, displayName: true, status: true, emailVerifiedAt: true } } },
    });
    if (!session || session.revokedAt || session.expiresAt <= new Date() || session.user.status !== 'ACTIVE' || !session.user.emailVerifiedAt) {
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
        data: { userId: session.userId, tokenHash: this.hashToken(rawNext), expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS) },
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
      select: { id: true, email: true, displayName: true, emailVerifiedAt: true, createdAt: true, profile: true },
    });
    if (!user) throw new UnauthorizedException();
    return user;
  }

  private async issueSession(userId: string, email: string, displayName: string) {
    const rawRefreshToken = randomBytes(48).toString('base64url');
    await this.prisma.session.create({
      data: { userId, tokenHash: this.hashToken(rawRefreshToken), expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS) },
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
