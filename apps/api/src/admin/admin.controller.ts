import { Controller, Get, Patch, Param, Body, Query, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Request } from 'express';
import { AdminGuard } from './admin.guard';
import { AdminService } from './admin.service';
import { UpdateUserStatusDto } from './admin.dto';

type AdminRequest = Request & { user: { userId: string; email: string } };

@UseGuards(AuthGuard('jwt'), AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('overview')
  overview() {
    return this.admin.overview();
  }

  @Get('users')
  users(@Query('search') search?: string) {
    return this.admin.listUsers(search);
  }

  @Patch('users/:id/status')
  updateUserStatus(@Param('id') id: string, @Body() body: UpdateUserStatusDto, @Req() request: AdminRequest) {
    return this.admin.updateUserStatus(id, body.status, request.user.userId);
  }
}
