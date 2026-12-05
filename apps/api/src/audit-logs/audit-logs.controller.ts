import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { RoleName } from '@eotc/shared-types';
import { AuthGuard } from '../auth/auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Controller('audit-logs')
@UseGuards(AuthGuard, RolesGuard)
@Roles(RoleName.SUPER_ADMIN, RoleName.SCHOOL_ADMIN)
export class AuditLogsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query('limit') limitParam?: string, @Query('action') action?: string) {
    const take = Math.min(Math.max(Number(limitParam) || 50, 1), 200);

    return this.prisma.auditLog.findMany({
      where: action ? { action } : undefined,
      orderBy: { createdAt: 'desc' },
      take,
      include: {
        user: {
          select: { id: true, email: true, fullName: true },
        },
      },
    });
  }
}
