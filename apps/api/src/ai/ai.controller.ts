import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Throttle } from '@nestjs/throttler';
import { Request } from 'express';
import { AiService } from './ai.service';
import { ChatDto } from './dto/chat.dto';

type AuthenticatedRequest = Request & { user: { userId: string; email: string } };

@Controller('ai')
@UseGuards(AuthGuard('jwt'))
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('chat')
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  chat(@Req() request: AuthenticatedRequest, @Body() body: ChatDto) {
    return this.ai.chat(request.user.userId, body);
  }
}
