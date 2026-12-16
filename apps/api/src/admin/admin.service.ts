import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { UserStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async overview() {
    const [users, activeUsers, suspendedUsers, conversations, messages] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.user.count({ where: { status: UserStatus.ACTIVE } }),
      this.prisma.user.count({ where: { status: UserStatus.SUSPENDED } }),
      this.prisma.conversation.count(),
      this.prisma.message.count({ where: { deletedAt: null } }),
    ]);
    return { users, activeUsers, suspendedUsers, conversations, messages };
  }

  async listUsers(search = '') {
    const term = search.trim();
    return this.prisma.user.findMany({
      where: term ? {
        OR: [
          { email: { contains: term, mode: 'insensitive' } },
          { displayName: { contains: term, mode: 'insensitive' } },
        ],
      } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: { id: true, email: true, displayName: true, status: true, emailVerifiedAt: true, createdAt: true },
    });
  }

  async updateUserStatus(userId: string, status: UserStatus, adminId: string) {
    if (userId === adminId && status !== UserStatus.ACTIVE) {
      throw new BadRequestException('حساب مدیریتی جاری را نمی‌توان از این پنل غیرفعال کرد.');
    }
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
    if (!user) throw new NotFoundException('کاربر پیدا نشد.');
    return this.prisma.user.update({
      where: { id: userId },
      data: { status },
      select: { id: true, email: true, displayName: true, status: true, emailVerifiedAt: true, createdAt: true },
    });
  }
}
