import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { EnrollmentStatus, RoleName as PrismaRoleName } from '@eotc/database';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';

@Injectable()
export class EnrollmentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  async listEnrollments() {
    return this.prisma.studentEnrollment.findMany({
      orderBy: { enrolledAt: 'desc' },
      include: {
        student: { select: { id: true, fullName: true, email: true, status: true } },
        teacher: { select: { id: true, fullName: true, email: true } },
        subject: {
          select: {
            id: true,
            name: true,
            department: { select: { id: true, name: true } },
          },
        },
      },
    });
  }

  async enrollStudent(params: {
    actorId: string;
    studentId: string;
    subjectId: string;
    teacherId: string;
    ipAddress?: string;
  }) {
    const [student, teacher, subject] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: params.studentId },
        include: { userRoles: { include: { role: true } } },
      }),
      this.prisma.user.findUnique({
        where: { id: params.teacherId },
        include: { userRoles: { include: { role: true } } },
      }),
      this.prisma.subject.findUnique({ where: { id: params.subjectId } }),
    ]);

    if (!student) throw new NotFoundException('Student not found');
    if (!teacher) throw new NotFoundException('Teacher not found');
    if (!subject) throw new NotFoundException('Subject not found');

    if (!student.userRoles.some((ur) => ur.role.name === PrismaRoleName.STUDENT)) {
      throw new BadRequestException('Selected user does not have the STUDENT role');
    }
    if (!teacher.userRoles.some((ur) => ur.role.name === PrismaRoleName.TEACHER)) {
      throw new BadRequestException('Selected user does not have the TEACHER role');
    }

    const enrollment = await this.prisma.studentEnrollment.upsert({
      where: {
        studentId_subjectId: {
          studentId: params.studentId,
          subjectId: params.subjectId,
        },
      },
      update: {
        teacherId: params.teacherId,
        status: EnrollmentStatus.ACTIVE,
      },
      create: {
        studentId: params.studentId,
        subjectId: params.subjectId,
        teacherId: params.teacherId,
        status: EnrollmentStatus.ACTIVE,
      },
      include: {
        student: { select: { id: true, fullName: true, email: true } },
        teacher: { select: { id: true, fullName: true, email: true } },
        subject: { select: { id: true, name: true } },
      },
    });

    await this.auditLogs.log({
      userId: params.actorId,
      action: 'STUDENT_ENROLLED',
      metadata: {
        enrollmentId: enrollment.id,
        studentId: params.studentId,
        subjectId: params.subjectId,
        teacherId: params.teacherId,
      },
      ipAddress: params.ipAddress,
    });

    return enrollment;
  }

  async removeEnrollment(id: string, actorId: string) {
    await this.prisma.studentEnrollment.delete({ where: { id } });

    await this.auditLogs.log({
      userId: actorId,
      action: 'STUDENT_ENROLLMENT_REMOVED',
      metadata: { enrollmentId: id },
    });

    return { removed: true };
  }
}
