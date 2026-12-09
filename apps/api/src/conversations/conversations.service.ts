import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ConversationType, UserStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDirectDto } from './dto/create-direct.dto';
import { CreateGroupDto } from './dto/create-group.dto';

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  async createDirect(userId: string, input: CreateDirectDto) {
    if (userId === input.peerUserId) throw new ForbiddenException('A direct conversation requires another member.');
    const peer = await this.prisma.user.findFirst({
      where: { id: input.peerUserId, status: UserStatus.ACTIVE },
      select: { id: true },
    });
    if (!peer) throw new NotFoundException('Member not found.');
    const existing = await this.prisma.conversation.findFirst({
      where: {
        type: ConversationType.DIRECT,
        AND: [
          { participants: { some: { userId } } },
          { participants: { some: { userId: input.peerUserId } } },
        ],
      },
      include: { participants: { select: { userId: true } } },
    });
    if (existing && existing.participants.length === 2) return existing;
    return this.prisma.conversation.create({
      data: {
        type: ConversationType.DIRECT,
        participants: { create: [{ userId }, { userId: input.peerUserId }] },
      },
      include: { participants: { select: { userId: true } } },
    });
  }

  async createGroup(userId: string, input: CreateGroupDto) {
    const memberIds = [...new Set([userId, ...input.memberUserIds])];
    const activeMembers = await this.prisma.user.findMany({
      where: { id: { in: memberIds }, status: UserStatus.ACTIVE },
      select: { id: true },
    });
    if (activeMembers.length !== memberIds.length) throw new NotFoundException('One or more members were not found.');
    return this.prisma.conversation.create({
      data: {
        type: ConversationType.GROUP,
        title: input.title.trim(),
        participants: { create: memberIds.map((id) => ({ userId: id })) },
      },
      include: { participants: { select: { userId: true } } },
    });
  }

  async listForUser(userId: string) {
    return this.prisma.conversation.findMany({
      where: { participants: { some: { userId } } },
      orderBy: { updatedAt: 'desc' },
      include: {
        participants: {
          select: { userId: true, user: { select: { displayName: true, status: true } } },
        },
        messages: { take: 1, orderBy: { createdAt: 'desc' }, select: { id: true, body: true, createdAt: true, senderId: true } },
      },
    });
  }

  async listMessages(userId: string, conversationId: string, take = 50) {
    await this.assertMember(userId, conversationId);
    const safeTake = Math.min(Math.max(take, 1), 100);
    const rows = await this.prisma.message.findMany({
      where: { conversationId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: safeTake,
      include: { sender: { select: { id: true, displayName: true } } },
    });
    return rows.reverse();
  }

  async sendMessage(userId: string, conversationId: string, body: string) {
    await this.assertMember(userId, conversationId);
    const cleanBody = body.trim();
    if (!cleanBody) throw new ForbiddenException('Message cannot be empty.');
    return this.prisma.$transaction(async (tx) => {
      const message = await tx.message.create({
        data: { conversationId, senderId: userId, body: cleanBody },
        include: { sender: { select: { id: true, displayName: true } } },
      });
      await tx.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
      return message;
    });
  }

  private async assertMember(userId: string, conversationId: string) {
    const membership = await this.prisma.conversationParticipant.findUnique({
      where: { conversationId_userId: { conversationId, userId } },
      select: { id: true },
    });
    if (!membership) throw new ForbiddenException('You are not a member of this conversation.');
  }
}
