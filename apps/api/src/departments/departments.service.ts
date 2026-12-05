import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { RoleName as PrismaRoleName } from '@eotc/database';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@Injectable()
export class DepartmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async listDepartments() {
    return this.prisma.department.findMany({
      orderBy: { name: 'asc' },
      include: {
        subjects: { orderBy: { name: 'asc' } },
        teacherAssignments: {
          include: {
            user: { select: { id: true, fullName: true, email: true, status: true } },
          },
        },
      },
    });
  }

  async createDepartment(params: {
    actorId: string;
    name: string;
    description?: string;
    ipAddress?: string;
  }) {
    const name = params.name.trim();
    const existing = await this.prisma.department.findUnique({ where: { name } });
    if (existing) {
      throw new ConflictException('Department already exists');
    }

    const dept = await this.prisma.department.create({
      data: { name, description: params.description?.trim() },
    });

    await this.auditLogs.log({
      userId: params.actorId,
      action: 'DEPARTMENT_CREATED',
      metadata: { departmentId: dept.id, name: dept.name },
      ipAddress: params.ipAddress,
    });

    return dept;
  }

  async createSubject(params: {
    actorId: string;
    departmentId: string;
    name: string;
    description?: string;
    ipAddress?: string;
  }) {
    const dept = await this.prisma.department.findUnique({ where: { id: params.departmentId } });
    if (!dept) {
      throw new NotFoundException('Department not found');
    }

    const name = params.name.trim();
    const existing = await this.prisma.subject.findUnique({
      where: { departmentId_name: { departmentId: params.departmentId, name } },
    });
    if (existing) {
      throw new ConflictException('Subject already exists in this department');
    }

    const subject = await this.prisma.subject.create({
      data: {
        departmentId: params.departmentId,
        name,
        description: params.description?.trim(),
      },
    });

    await this.auditLogs.log({
      userId: params.actorId,
      action: 'SUBJECT_CREATED',
      metadata: { subjectId: subject.id, departmentId: params.departmentId, name: subject.name },
      ipAddress: params.ipAddress,
    });

    return subject;
  }

  async assignTeacher(params: {
    actorId: string;
    teacherId: string;
    departmentId: string;
    ipAddress?: string;
  }) {
    const [teacher, dept] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: params.teacherId },
        include: { userRoles: { include: { role: true } } },
      }),
      this.prisma.department.findUnique({ where: { id: params.departmentId } }),
    ]);

    if (!teacher) throw new NotFoundException('Teacher not found');
    if (!dept) throw new NotFoundException('Department not found');

    const isTeacher = teacher.userRoles.some((ur) => ur.role.name === PrismaRoleName.TEACHER);
    if (!isTeacher) {
      throw new BadRequestException('Selected user does not have the TEACHER role');
    }

    const assignment = await this.prisma.teacherAssignment.upsert({
      where: {
        userId_departmentId: {
          userId: params.teacherId,
          departmentId: params.departmentId,
        },
      },
      update: {},
      create: {
        userId: params.teacherId,
        departmentId: params.departmentId,
      },
    });

    await this.auditLogs.log({
      userId: params.actorId,
      action: 'TEACHER_ASSIGNED_TO_DEPARTMENT',
      metadata: { teacherId: params.teacherId, departmentId: params.departmentId },
      ipAddress: params.ipAddress,
    });

    return assignment;
  }

  async removeTeacherAssignment(teacherId: string, departmentId: string, actorId: string) {
    await this.prisma.teacherAssignment.delete({
      where: { userId_departmentId: { userId: teacherId, departmentId } },
    });

    await this.auditLogs.log({
      userId: actorId,
      action: 'TEACHER_REMOVED_FROM_DEPARTMENT',
      metadata: { teacherId, departmentId },
    });

    return { removed: true };
  }
}
