import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import * as crypto from 'crypto';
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
      hasPassword: user.hasPassword,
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

  private signOAuthState(): string {
    const nonce = crypto.randomBytes(16).toString('hex');
    const exp = Date.now() + 10 * 60 * 1000;
    const secret = process.env.SESSION_SECRET || 'dev-oauth-secret';
    const sig = crypto.createHmac('sha256', secret).update(`${nonce}:${exp}`).digest('hex');
    return Buffer.from(`${nonce}:${exp}:${sig}`).toString('base64url');
  }

  private verifyOAuthState(state: string): boolean {
    try {
      const [nonce, expStr, sig] = Buffer.from(state, 'base64url').toString('utf8').split(':');
      if (!nonce || !expStr || !sig) return false;
      if (Number(expStr) <= Date.now()) return false;
      const secret = process.env.SESSION_SECRET || 'dev-oauth-secret';
      const expected = crypto
        .createHmac('sha256', secret)
        .update(`${nonce}:${expStr}`)
        .digest('hex');
      return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
    } catch {
      return false;
    }
  }

  @Get('google')
  googleStart(@Req() req: Request, @Res() res: Response) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

    if (!clientId || !clientSecret) {
      return res.redirect(
        `${frontendUrl}/login?oauthError=${encodeURIComponent('Google Sign-In is not configured yet.')}`,
      );
    }

    const redirectUri =
      process.env.GOOGLE_REDIRECT_URI?.trim() ||
      `${req.protocol}://${req.get('host')}/api/auth/google/callback`;

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state: this.signOAuthState(),
      prompt: 'select_account',
    });

    return res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  }

  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') oauthErr: string | undefined,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';

    if (oauthErr || !code || !state || !this.verifyOAuthState(state)) {
      return res.redirect(
        `${frontendUrl}/login?oauthError=${encodeURIComponent('Google authentication was cancelled or invalid.')}`,
      );
    }

    const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
    if (!clientId || !clientSecret) {
      return res.redirect(
        `${frontendUrl}/login?oauthError=${encodeURIComponent('Google Sign-In is not configured.')}`,
      );
    }

    const redirectUri =
      process.env.GOOGLE_REDIRECT_URI?.trim() ||
      `${req.protocol}://${req.get('host')}/api/auth/google/callback`;

    try {
      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });

      const tokenData = (await tokenRes.json()) as { access_token?: string };
      if (!tokenRes.ok || !tokenData.access_token) {
        return res.redirect(
          `${frontendUrl}/login?oauthError=${encodeURIComponent('Failed to verify Google login.')}`,
        );
      }

      const userInfoRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const profile = (await userInfoRes.json()) as {
        email?: string;
        email_verified?: boolean;
        name?: string;
      };

      if (!profile.email || !profile.email_verified) {
        return res.redirect(
          `${frontendUrl}/login?oauthError=${encodeURIComponent('A verified Google email is required.')}`,
        );
      }

      const result = await this.authService.loginWithGoogle({
        email: profile.email,
        fullName: profile.name || profile.email.split('@')[0],
        ipAddress: req.ip,
        userAgent: req.headers['user-agent'],
      });

      if (result.outcome === 'PENDING_APPROVAL') {
        return res.redirect(`${frontendUrl}/login?oauthStatus=pending`);
      }

      if (result.outcome === 'BLOCKED') {
        return res.redirect(
          `${frontendUrl}/login?oauthError=${encodeURIComponent('Your account is pending approval or suspended.')}`,
        );
      }

      const isSecure = process.env.COOKIE_SECURE === 'true';
      res.cookie(SESSION_COOKIE_NAME, result.token, {
        httpOnly: true,
        secure: isSecure,
        sameSite: isSecure ? 'none' : 'lax',
        expires: result.expiresAt,
        path: '/',
      });

      const rolesParam = encodeURIComponent(result.user.roles.join(','));
      const tokenParam = encodeURIComponent(result.token);
      return res.redirect(`${frontendUrl}/auth/callback#token=${tokenParam}&roles=${rolesParam}`);
    } catch {
      return res.redirect(
        `${frontendUrl}/login?oauthError=${encodeURIComponent('Google authentication failed. Please try again.')}`,
      );
    }
  }
}
