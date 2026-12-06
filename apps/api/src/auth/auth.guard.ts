import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { RoleName, UserStatus } from '@eotc/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { hashSessionToken } from '../common/crypto.util';

export const SESSION_COOKIE_NAME = 'eotc_session';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const cookieToken: string | undefined = request.cookies?.[SESSION_COOKIE_NAME];
    const authHeader: string | undefined = request.headers?.authorization;
    const bearerToken =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : undefined;
    const token = bearerToken || cookieToken;

    if (!token) {
      throw new UnauthorizedException('Authentication required');
    }

    const tokenHash = hashSessionToken(token);
    const session = await this.prisma.session.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            userRoles: {
              include: { role: true },
            },
          },
        },
      },
    });

    if (!session || session.revokedAt !== null || session.expiresAt <= new Date()) {
      throw new UnauthorizedException('Session invalid or expired');
    }

    if (session.user.status !== UserStatus.ACTIVE) {
      throw new UnauthorizedException('Account is suspended or inactive');
    }

    request.user = {
      id: session.user.id,
      email: session.user.email,
      fullName: session.user.fullName,
      status: session.user.status as UserStatus,
      hasPassword: session.user.hasPassword,
      roles: session.user.userRoles.map((ur) => ur.role.name as RoleName),
      sessionId: session.id,
    };

    return true;
  }
}
