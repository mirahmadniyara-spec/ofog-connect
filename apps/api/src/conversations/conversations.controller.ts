import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { ConversationsService } from './conversations.service';
import { CreateDirectDto } from './dto/create-direct.dto';
import { CreateGroupDto } from './dto/create-group.dto';
import { SendMessageDto } from './dto/send-message.dto';

type AuthenticatedRequest = Request & { user: { userId: string } };

@UseGuards(AuthGuard('jwt'))
@Controller('conversations')
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Get()
  list(@Req() req: AuthenticatedRequest) {
    return this.conversations.listForUser(req.user.userId);
  }

  @Post('direct')
  createDirect(@Req() req: AuthenticatedRequest, @Body() body: CreateDirectDto) {
    return this.conversations.createDirect(req.user.userId, body);
  }

  @Post('groups')
  createGroup(@Req() req: AuthenticatedRequest, @Body() body: CreateGroupDto) {
    return this.conversations.createGroup(req.user.userId, body);
  }

  @Get(':id/messages')
  listMessages(
    @Req() req: AuthenticatedRequest,
    @Param('id') id: string,
    @Query('take') take?: string,
  ) {
    const parsedTake = take === undefined ? 50 : Number(take);
    return this.conversations.listMessages(req.user.userId, id, Number.isFinite(parsedTake) ? parsedTake : 50);
  }

  @Post(':id/messages')
  sendMessage(@Req() req: AuthenticatedRequest, @Param('id') id: string, @Body() body: SendMessageDto) {
    return this.conversations.sendMessage(req.user.userId, id, body.body);
  }
}
