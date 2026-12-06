import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AuthUser, RoleName, UserStatus } from '@eotc/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import {
  generateSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from '../common/crypto.util';

@Injectable()
export class AuthService {
  private readonly failedAttempts = new Map<string, { count: number; resetAt: number }>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private checkRateLimit(key: string) {
    const entry = this.failedAttempts.get(key);
    if (!entry) return;
    if (Date.now() > entry.resetAt) {
      this.failedAttempts.delete(key);
      return;
    }
    if (entry.count >= 10) {
      throw new HttpException(
        'Too many failed login attempts. Please try again in 15 minutes.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
  }

  private recordFailedAttempt(key: string) {
    const now = Date.now();
    const existing = this.failedAttempts.get(key);
    if (!existing || now > existing.resetAt) {
      this.failedAttempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    } else {
      existing.count += 1;
    }
  }

  async login(params: {
    email: string;
    password: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<{ token: string; expiresAt: Date; user: AuthUser }> {
    const email = params.email.trim().toLowerCase();
    const rateKey = `${params.ipAddress || 'unknown'}:${email}`;
    this.checkRateLimit(rateKey);

    const user = await this.prisma.user.findUnique({
      where: { email },
      include: {
        userRoles: {
          include: { role: true },
        },
      },
    });

    if (!user || !verifyPassword(params.password, user.passwordHash)) {
      this.recordFailedAttempt(rateKey);
      await this.auditLogs.log({
        userId: user?.id ?? null,
        action: 'LOGIN_FAILED',
        metadata: { email },
        ipAddress: params.ipAddress,
      });
      throw new UnauthorizedException('Invalid email or password');
    }

    this.failedAttempts.delete(rateKey);

    if (user.status !== UserStatus.ACTIVE) {
      await this.auditLogs.log({
        userId: user.id,
        action: 'LOGIN_BLOCKED_INACTIVE',
        metadata: { status: user.status },
        ipAddress: params.ipAddress,
      });
      throw new UnauthorizedException('Account is suspended or inactive');
    }

    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);
    const ttlHours = Number(process.env.SESSION_TTL_HOURS || 24);
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

    await this.prisma.$transaction([
      this.prisma.session.create({
        data: {
          userId: user.id,
          tokenHash,
          ipAddress: params.ipAddress,
          userAgent: params.userAgent,
          expiresAt,
        },
      }),
      this.prisma.user.update({
        where: { id: user.id },
        data: { lastLogin: new Date() },
      }),
    ]);

    await this.auditLogs.log({
      userId: user.id,
      action: 'LOGIN_SUCCESS',
      ipAddress: params.ipAddress,
    });

    return {
      token,
      expiresAt,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        status: user.status as UserStatus,
        hasPassword: user.hasPassword,
        roles: user.userRoles.map((ur) => ur.role.name as RoleName),
      },
    };
  }

  async logout(sessionId: string, userId: string, ipAddress?: string) {
    await this.prisma.session.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });

    await this.auditLogs.log({
      userId,
      action: 'LOGOUT',
      ipAddress,
    });
  }

  async changePassword(params: {
    userId: string;
    currentSessionId: string;
    currentPassword: string;
    newPassword: string;
    ipAddress?: string;
  }) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: params.userId },
    });

    if (user.hasPassword && !verifyPassword(params.currentPassword, user.passwordHash)) {
      throw new BadRequestException('Current password is incorrect');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: params.userId },
        data: {
          passwordHash: hashPassword(params.newPassword),
          hasPassword: true,
        },
      }),
      // Revoke all other active sessions on password change
      this.prisma.session.updateMany({
        where: {
          userId: params.userId,
          id: { not: params.currentSessionId },
          revokedAt: null,
        },
        data: { revokedAt: new Date() },
      }),
    ]);

    await this.auditLogs.log({
      userId: params.userId,
      action: 'PASSWORD_CHANGED',
      ipAddress: params.ipAddress,
    });
  }

  async revokeAllUserSessions(targetUserId: string, actorUserId: string, ipAddress?: string) {
    const result = await this.prisma.session.updateMany({
      where: {
        userId: targetUserId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    await this.auditLogs.log({
      userId: actorUserId,
      action: 'SESSIONS_REVOKED_BY_ADMIN',
      metadata: { targetUserId, revokedCount: result.count },
      ipAddress,
    });

    return { revokedCount: result.count };
  }

  async loginWithGoogle(params: {
    email: string;
    fullName: string;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<
    | { outcome: 'OK'; token: string; expiresAt: Date; user: AuthUser }
    | { outcome: 'PENDING_APPROVAL' }
    | { outcome: 'BLOCKED'; userStatus: UserStatus }
  > {
    const email = params.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({
      where: { email },
      include: { userRoles: { include: { role: true } } },
    });

    if (!existing) {
      const studentRole = await this.prisma.role.findUniqueOrThrow({
        where: { name: RoleName.STUDENT },
      });

      const created = await this.prisma.user.create({
        data: {
          email,
          passwordHash: hashPassword(generateSessionToken()),
          hasPassword: false,
          fullName: params.fullName.trim() || email.split('@')[0],
          status: UserStatus.INACTIVE,
          userRoles: { create: { roleId: studentRole.id } },
        },
      });

      await this.auditLogs.log({
        userId: created.id,
        action: 'GOOGLE_SIGNUP_PENDING_APPROVAL',
        metadata: { email },
        ipAddress: params.ipAddress,
      });

      return { outcome: 'PENDING_APPROVAL' };
    }

    if (existing.status !== UserStatus.ACTIVE) {
      await this.auditLogs.log({
        userId: existing.id,
        action: 'LOGIN_BLOCKED_INACTIVE',
        metadata: { status: existing.status, provider: 'google' },
        ipAddress: params.ipAddress,
      });
      return { outcome: 'BLOCKED', userStatus: existing.status as UserStatus };
    }

    const token = generateSessionToken();
    const tokenHash = hashSessionToken(token);
    const ttlHours = Number(process.env.SESSION_TTL_HOURS || 24);
    const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

    await this.prisma.$transaction([
      this.prisma.session.create({
        data: {
          userId: existing.id,
          tokenHash,
          ipAddress: params.ipAddress,
          userAgent: params.userAgent,
          expiresAt,
        },
      }),
      this.prisma.user.update({
        where: { id: existing.id },
        data: { lastLogin: new Date() },
      }),
    ]);

    await this.auditLogs.log({
      userId: existing.id,
      action: 'LOGIN_SUCCESS_GOOGLE',
      ipAddress: params.ipAddress,
    });

    return {
      outcome: 'OK',
      token,
      expiresAt,
      user: {
        id: existing.id,
        email: existing.email,
        fullName: existing.fullName,
        status: existing.status as UserStatus,
        hasPassword: existing.hasPassword,
        roles: existing.userRoles.map((ur) => ur.role.name as RoleName),
      },
    };
  }
}
