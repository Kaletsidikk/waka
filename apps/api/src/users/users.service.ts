import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoleName as PrismaRoleName, UserStatus as PrismaUserStatus } from '@eotc/database';
import { RoleName, UserStatus } from '@eotc/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { hashPassword } from '../common/crypto.util';
import { RequestUser } from '../auth/current-user.decorator';

const ADMIN_ROLES: RoleName[] = [RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN];

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private isSuperAdmin(user: RequestUser): boolean {
    return user.roles.includes(RoleName.SUPER_ADMIN);
  }

  private assertCanManageRoles(actor: RequestUser, targetRoles: RoleName[]) {
    const assignsAdminRole = targetRoles.some((r) => ADMIN_ROLES.includes(r));
    if (assignsAdminRole && !this.isSuperAdmin(actor)) {
      throw new ForbiddenException('Only Super Administrators can assign administrator roles');
    }
  }

  async listUsers(params: { role?: string; status?: string; search?: string }) {
    const where: Prisma.UserWhereInput = {};

    if (params.status && Object.values(UserStatus).includes(params.status as UserStatus)) {
      where.status = params.status as PrismaUserStatus;
    }

    if (params.role && Object.values(RoleName).includes(params.role as RoleName)) {
      where.userRoles = {
        some: {
          role: { name: params.role as PrismaRoleName },
        },
      };
    }

    if (params.search?.trim()) {
      const q = params.search.trim();
      where.OR = [
        { email: { contains: q, mode: 'insensitive' } },
        { fullName: { contains: q, mode: 'insensitive' } },
      ];
    }

    const now = new Date();
    const users = await this.prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        fullName: true,
        status: true,
        lastLogin: true,
        createdAt: true,
        userRoles: {
          select: { role: { select: { name: true } } },
        },
        _count: {
          select: {
            sessions: {
              where: { revokedAt: null, expiresAt: { gt: now } },
            },
          },
        },
      },
    });

    return users.map((u) => ({
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      status: u.status,
      lastLogin: u.lastLogin,
      createdAt: u.createdAt,
      roles: u.userRoles.map((ur) => ur.role.name),
      activeSessions: u._count.sessions,
    }));
  }

  async createUser(params: {
    actor: RequestUser;
    email: string;
    password: string;
    fullName: string;
    roles: RoleName[];
    ipAddress?: string;
  }) {
    this.assertCanManageRoles(params.actor, params.roles);

    const email = params.email.trim().toLowerCase();
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('A user with this email already exists');
    }

    const roleRecords = await this.prisma.role.findMany({
      where: { name: { in: params.roles as PrismaRoleName[] } },
    });

    if (roleRecords.length !== params.roles.length) {
      throw new BadRequestException('One or more invalid roles specified');
    }

    const user = await this.prisma.user.create({
      data: {
        email,
        passwordHash: hashPassword(params.password),
        fullName: params.fullName.trim(),
        status: PrismaUserStatus.ACTIVE,
        userRoles: {
          create: roleRecords.map((r) => ({ roleId: r.id })),
        },
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        status: true,
        createdAt: true,
        userRoles: { select: { role: { select: { name: true } } } },
      },
    });

    await this.auditLogs.log({
      userId: params.actor.id,
      action: 'USER_CREATED',
      metadata: {
        targetUserId: user.id,
        email: user.email,
        roles: params.roles,
      },
      ipAddress: params.ipAddress,
    });

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      status: user.status,
      createdAt: user.createdAt,
      roles: user.userRoles.map((ur) => ur.role.name),
      activeSessions: 0,
    };
  }

  async updateStatus(params: {
    actor: RequestUser;
    targetUserId: string;
    status: UserStatus;
    ipAddress?: string;
  }) {
    if (params.actor.id === params.targetUserId && params.status !== UserStatus.ACTIVE) {
      throw new BadRequestException('You cannot suspend or deactivate your own account');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: params.targetUserId },
      include: { userRoles: { include: { role: true } } },
    });

    if (!target) {
      throw new NotFoundException('User not found');
    }

    const targetRoles = target.userRoles.map((ur) => ur.role.name as RoleName);
    if (targetRoles.includes(RoleName.SUPER_ADMIN) && !this.isSuperAdmin(params.actor)) {
      throw new ForbiddenException('Only a Super Administrator can modify another Super Administrator');
    }

    const shouldRevokeSessions = params.status !== UserStatus.ACTIVE;

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: params.targetUserId },
        data: { status: params.status as PrismaUserStatus },
      });

      if (shouldRevokeSessions) {
        await tx.session.updateMany({
          where: { userId: params.targetUserId, revokedAt: null },
          data: { revokedAt: new Date() },
        });
      }
    });

    await this.auditLogs.log({
      userId: params.actor.id,
      action: 'USER_STATUS_UPDATED',
      metadata: {
        targetUserId: params.targetUserId,
        previousStatus: target.status,
        newStatus: params.status,
        sessionsRevoked: shouldRevokeSessions,
      },
      ipAddress: params.ipAddress,
    });

    return { id: params.targetUserId, status: params.status };
  }

  async updateRoles(params: {
    actor: RequestUser;
    targetUserId: string;
    roles: RoleName[];
    ipAddress?: string;
  }) {
    this.assertCanManageRoles(params.actor, params.roles);

    const target = await this.prisma.user.findUnique({
      where: { id: params.targetUserId },
      include: { userRoles: { include: { role: true } } },
    });

    if (!target) {
      throw new NotFoundException('User not found');
    }

    const existingRoles = target.userRoles.map((ur) => ur.role.name as RoleName);
    if (existingRoles.includes(RoleName.SUPER_ADMIN) && !this.isSuperAdmin(params.actor)) {
      throw new ForbiddenException('Only a Super Administrator can modify a Super Administrator');
    }

    const roleRecords = await this.prisma.role.findMany({
      where: { name: { in: params.roles as PrismaRoleName[] } },
    });

    await this.prisma.$transaction([
      this.prisma.userRole.deleteMany({ where: { userId: params.targetUserId } }),
      this.prisma.userRole.createMany({
        data: roleRecords.map((r) => ({ userId: params.targetUserId, roleId: r.id })),
      }),
    ]);

    await this.auditLogs.log({
      userId: params.actor.id,
      action: 'USER_ROLES_UPDATED',
      metadata: {
        targetUserId: params.targetUserId,
        previousRoles: existingRoles,
        newRoles: params.roles,
      },
      ipAddress: params.ipAddress,
    });

    return { id: params.targetUserId, roles: params.roles };
  }

  async updateUser(params: {
    actor: RequestUser;
    targetUserId: string;
    fullName: string;
    email: string;
    roles: RoleName[];
    ipAddress?: string;
  }) {
    this.assertCanManageRoles(params.actor, params.roles);

    const target = await this.prisma.user.findUnique({
      where: { id: params.targetUserId },
      include: { userRoles: { include: { role: true } } },
    });

    if (!target) {
      throw new NotFoundException('User not found');
    }

    const existingRoles = target.userRoles.map((ur) => ur.role.name as RoleName);
    if (existingRoles.includes(RoleName.SUPER_ADMIN) && !this.isSuperAdmin(params.actor)) {
      throw new ForbiddenException('Only a Super Administrator can modify a Super Administrator');
    }

    const normalizedEmail = params.email.trim().toLowerCase();
    if (normalizedEmail !== target.email) {
      const emailTaken = await this.prisma.user.findUnique({
        where: { email: normalizedEmail },
      });
      if (emailTaken) {
        throw new ConflictException('A user with this email already exists');
      }
    }

    const roleRecords = await this.prisma.role.findMany({
      where: { name: { in: params.roles as PrismaRoleName[] } },
    });

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: params.targetUserId },
        data: {
          fullName: params.fullName.trim(),
          email: normalizedEmail,
        },
      }),
      this.prisma.userRole.deleteMany({ where: { userId: params.targetUserId } }),
      this.prisma.userRole.createMany({
        data: roleRecords.map((r) => ({ userId: params.targetUserId, roleId: r.id })),
      }),
    ]);

    await this.auditLogs.log({
      userId: params.actor.id,
      action: 'USER_UPDATED',
      metadata: {
        targetUserId: params.targetUserId,
        fullName: params.fullName.trim(),
        email: normalizedEmail,
        roles: params.roles,
      },
      ipAddress: params.ipAddress,
    });

    return {
      id: params.targetUserId,
      fullName: params.fullName.trim(),
      email: normalizedEmail,
      roles: params.roles,
    };
  }
}
