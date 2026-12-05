import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { RoleName } from '@eotc/shared-types';
import { changePasswordSchema, loginSchema } from '@eotc/validation';
import { AuthService } from './auth.service';
import { AuthGuard, SESSION_COOKIE_NAME } from './auth.guard';
import { RolesGuard } from './roles.guard';
import { Roles } from './roles.decorator';
import { CurrentUser, RequestUser } from './current-user.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    const result = await this.authService.login({
      email: parsed.data.email,
      password: parsed.data.password,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
    });

    const isSecure = process.env.COOKIE_SECURE === 'true';
    res.cookie(SESSION_COOKIE_NAME, result.token, {
      httpOnly: true,
      secure: isSecure,
      sameSite: isSecure ? 'none' : 'lax',
      expires: result.expiresAt,
      path: '/',
    });

    return { user: result.user, sessionToken: result.token };
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async logout(
    @CurrentUser() user: RequestUser,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.authService.logout(user.sessionId, user.id, req.ip);
    res.clearCookie(SESSION_COOKIE_NAME, { path: '/' });
    return { message: 'Logged out' };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@CurrentUser() user: RequestUser) {
    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      status: user.status,
      roles: user.roles,
    };
  }

  @Post('change-password')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async changePassword(
    @CurrentUser() user: RequestUser,
    @Body() body: unknown,
    @Req() req: Request,
  ) {
    const parsed = changePasswordSchema.safeParse(body);
    if (!parsed.success) {
      throw new BadRequestException(parsed.error.flatten());
    }

    await this.authService.changePassword({
      userId: user.id,
      currentSessionId: user.sessionId,
      currentPassword: parsed.data.currentPassword,
      newPassword: parsed.data.newPassword,
      ipAddress: req.ip,
    });

    return { message: 'Password updated' };
  }

  @Post('revoke/:userId')
  @UseGuards(AuthGuard, RolesGuard)
  @Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
  @HttpCode(HttpStatus.OK)
  async revokeUserSessions(
    @Param('userId') targetUserId: string,
    @CurrentUser() actor: RequestUser,
    @Req() req: Request,
  ) {
    return this.authService.revokeAllUserSessions(targetUserId, actor.id, req.ip);
  }
}
