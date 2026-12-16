import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

type AdminRequest = { user?: { email?: string } };

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AdminRequest>();
    const email = request.user?.email?.trim().toLowerCase();
    const allowed = (this.config.get<string>('ADMIN_EMAILS') ?? '')
      .split(',')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);
    if (!email || !allowed.includes(email)) {
      throw new ForbiddenException('دسترسی مدیریت برای این حساب فعال نیست.');
    }
    return true;
  }
}
