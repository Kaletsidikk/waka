import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ClassStatus,
  ClassType,
  EnrollmentStatus,
  RoleName as PrismaRoleName,
  UserStatus,
} from '@eotc/database';
import { RoleName } from '@eotc/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { RequestUser } from '../auth/current-user.decorator';

@Injectable()
export class ClassesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async listClasses(actor: RequestUser) {
    const isAdmin =
      actor.roles.includes(RoleName.SUPER_ADMIN) ||
      actor.roles.includes(RoleName.SCHOOL_ADMIN);

    return this.prisma.class.findMany({
      where: isAdmin ? undefined : { teacherId: actor.id },
      orderBy: { scheduledAt: 'desc' },
      take: 100,
      include: {
        subject: {
          select: {
            id: true,
            name: true,
            department: { select: { id: true, name: true } },
          },
        },
        teacher: { select: { id: true, fullName: true, email: true } },
        participants: {
          include: {
            user: { select: { id: true, fullName: true, email: true } },
          },
        },
        session: {
          select: { id: true, status: true, jitsiRoomId: true },
        },
      },
    });
  }

  async scheduleClass(params: {
    actor: RequestUser;
    subjectId: string;
    teacherId: string;
    classType: 'ONE_TO_ONE' | 'GROUP';
    scheduledAt: string;
    durationMinutes: number;
    studentIds: string[];
    ipAddress?: string;
  }) {
    const isAdmin =
      params.actor.roles.includes(RoleName.SUPER_ADMIN) ||
      params.actor.roles.includes(RoleName.SCHOOL_ADMIN);

    if (!isAdmin && params.teacherId !== params.actor.id) {
      throw new ForbiddenException('Teachers can only schedule classes for themselves');
    }

    const uniqueStudentIds = Array.from(new Set(params.studentIds));
    if (params.classType === 'ONE_TO_ONE' && uniqueStudentIds.length !== 1) {
      throw new BadRequestException('One-to-one classes must have exactly 1 student');
    }
    if (uniqueStudentIds.length > 3) {
      throw new BadRequestException('Maximum 3 students allowed per class');
    }

    const start = new Date(params.scheduledAt);
    const end = new Date(start.getTime() + params.durationMinutes * 60 * 1000);

    const [teacher, subject, enrollments, existingClasses] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: params.teacherId },
        include: { userRoles: { include: { role: true } } },
      }),
      this.prisma.subject.findUnique({ where: { id: params.subjectId } }),
      this.prisma.studentEnrollment.findMany({
        where: {
          subjectId: params.subjectId,
          studentId: { in: uniqueStudentIds },
          status: EnrollmentStatus.ACTIVE,
        },
        include: {
          student: { select: { id: true, status: true } },
        },
      }),
      this.prisma.class.findMany({
        where: {
          teacherId: params.teacherId,
          status: { in: [ClassStatus.SCHEDULED, ClassStatus.LIVE] },
          scheduledAt: {
            gte: new Date(start.getTime() - 180 * 60 * 1000),
            lte: end,
          },
        },
      }),
    ]);

    if (!teacher || teacher.status !== UserStatus.ACTIVE) {
      throw new NotFoundException('Active teacher not found');
    }
    if (!teacher.userRoles.some((ur) => ur.role.name === PrismaRoleName.TEACHER)) {
      throw new BadRequestException('Selected user does not have the TEACHER role');
    }
    if (!subject) {
      throw new NotFoundException('Subject not found');
    }

    if (enrollments.length !== uniqueStudentIds.length) {
      throw new BadRequestException(
        'All selected students must be actively enrolled in this subject',
      );
    }
    if (enrollments.some((e) => e.student.status !== UserStatus.ACTIVE)) {
      throw new BadRequestException('One or more selected students are suspended or inactive');
    }

    // Check teacher schedule overlap
    const hasConflict = existingClasses.some((c) => {
      const cStart = new Date(c.scheduledAt);
      const cEnd = new Date(cStart.getTime() + c.durationMinutes * 60 * 1000);
      return start < cEnd && end > cStart;
    });
    if (hasConflict) {
      throw new ConflictException('Teacher already has a scheduled class overlapping this time');
    }

    const created = await this.prisma.$transaction(async (tx) => {
      const cls = await tx.class.create({
        data: {
          subjectId: params.subjectId,
          teacherId: params.teacherId,
          classType: params.classType as ClassType,
          maxStudents: params.classType === 'ONE_TO_ONE' ? 1 : 3,
          scheduledAt: start,
          durationMinutes: params.durationMinutes,
          status: ClassStatus.SCHEDULED,
          participants: {
            create: [
              { userId: params.teacherId, role: 'TEACHER' },
              ...uniqueStudentIds.map((studentId) => ({
                userId: studentId,
                role: 'STUDENT',
              })),
            ],
          },
          schedules: {
            create: {
              teacherId: params.teacherId,
              startTime: start,
              endTime: end,
              isAvailable: false,
            },
          },
        },
        include: {
          subject: { select: { id: true, name: true } },
          teacher: { select: { id: true, fullName: true } },
          participants: {
            include: { user: { select: { id: true, fullName: true } } },
          },
        },
      });

      return cls;
    });

    await this.auditLogs.log({
      userId: params.actor.id,
      action: 'CLASS_SCHEDULED',
      metadata: {
        classId: created.id,
        subjectId: params.subjectId,
        teacherId: params.teacherId,
        studentIds: uniqueStudentIds,
        scheduledAt: start.toISOString(),
      },
      ipAddress: params.ipAddress,
    });

    return created;
  }

  async updateStatus(params: {
    actor: RequestUser;
    classId: string;
    status: ClassStatus;
    ipAddress?: string;
  }) {
    const cls = await this.prisma.class.findUnique({ where: { id: params.classId } });
    if (!cls) throw new NotFoundException('Class not found');

    const isAdmin =
      params.actor.roles.includes(RoleName.SUPER_ADMIN) ||
      params.actor.roles.includes(RoleName.SCHOOL_ADMIN);

    if (!isAdmin && cls.teacherId !== params.actor.id) {
      throw new ForbiddenException('You can only update your own classes');
    }

    const updated = await this.prisma.class.update({
      where: { id: params.classId },
      data: { status: params.status },
    });

    await this.auditLogs.log({
      userId: params.actor.id,
      action: 'CLASS_STATUS_UPDATED',
      metadata: {
        classId: params.classId,
        previousStatus: cls.status,
        newStatus: params.status,
      },
      ipAddress: params.ipAddress,
    });

    return updated;
  }
}
