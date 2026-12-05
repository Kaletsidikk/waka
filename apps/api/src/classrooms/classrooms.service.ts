import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { ClassStatus, SessionStatus, UserStatus } from '@eotc/database';
import { RoleName } from '@eotc/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { RequestUser } from '../auth/current-user.decorator';
import { generateJaasJwt } from './jaas-jwt.util';
import { ClassroomsGateway } from './classrooms.gateway';

@Injectable()
export class ClassroomsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
    private readonly gateway: ClassroomsGateway,
  ) {}

  private isAdmin(user: RequestUser): boolean {
    return (
      user.roles.includes(RoleName.SUPER_ADMIN) ||
      user.roles.includes(RoleName.SCHOOL_ADMIN)
    );
  }

  async startClassroom(classId: string, actor: RequestUser, ipAddress?: string) {
    const cls = await this.prisma.class.findUnique({
      where: { id: classId },
      include: {
        subject: { select: { name: true, department: { select: { name: true } } } },
        teacher: { select: { id: true, fullName: true, email: true, status: true } },
        session: true,
      },
    });

    if (!cls) throw new NotFoundException('Class not found');

    if (!this.isAdmin(actor) && cls.teacherId !== actor.id) {
      throw new ForbiddenException('Only the assigned teacher or an administrator can start this lesson');
    }

    if (cls.status === ClassStatus.CANCELLED || cls.status === ClassStatus.COMPLETED) {
      throw new BadRequestException(`Cannot start a class that is ${cls.status}`);
    }

    if (cls.teacher.status !== UserStatus.ACTIVE) {
      throw new ForbiddenException('Teacher account is not active');
    }

    const session = await this.prisma.$transaction(async (tx) => {
      let s = cls.session;
      if (!s) {
        const roomSuffix = crypto.randomBytes(6).toString('hex');
        const jitsiRoomId = `eotc-${cls.id.slice(0, 8)}-${roomSuffix}`;
        s = await tx.classroomSession.create({
          data: {
            classId: cls.id,
            jitsiRoomId,
            startedAt: new Date(),
            status: SessionStatus.LIVE,
          },
        });
      } else if (s.status !== SessionStatus.LIVE) {
        s = await tx.classroomSession.update({
          where: { id: s.id },
          data: { status: SessionStatus.LIVE, startedAt: s.startedAt ?? new Date() },
        });
      }

      if (cls.status !== ClassStatus.LIVE) {
        await tx.class.update({
          where: { id: cls.id },
          data: { status: ClassStatus.LIVE },
        });
      }

      return s;
    });

    await this.prisma.attendance.create({
      data: {
        sessionId: session.id,
        userId: actor.id,
      },
    });

    await this.auditLogs.log({
      userId: actor.id,
      action: 'CLASSROOM_STARTED',
      metadata: {
        classId: cls.id,
        sessionId: session.id,
        jitsiRoomId: session.jitsiRoomId,
      },
      ipAddress,
    });

    this.gateway.emitClassroomStarted(cls.id, session.id);

    const tokenData = generateJaasJwt({
      roomId: session.jitsiRoomId,
      userId: actor.id,
      fullName: actor.fullName,
      email: actor.email,
      isModerator: true,
    });

    return {
      classId: cls.id,
      sessionId: session.id,
      jitsiRoomId: session.jitsiRoomId,
      subjectName: cls.subject.name,
      departmentName: cls.subject.department.name,
      teacherName: cls.teacher.fullName,
      isModerator: true,
      ...tokenData,
    };
  }

  async joinClassroom(classId: string, actor: RequestUser, ipAddress?: string) {
    const cls = await this.prisma.class.findUnique({
      where: { id: classId },
      include: {
        subject: { select: { name: true, department: { select: { name: true } } } },
        teacher: { select: { id: true, fullName: true } },
        participants: true,
        session: true,
      },
    });

    if (!cls) throw new NotFoundException('Class not found');

    const isParticipant = cls.participants.some((p) => p.userId === actor.id);
    if (!isParticipant && !this.isAdmin(actor)) {
      throw new ForbiddenException('You are not authorized to join this classroom');
    }

    if (cls.status !== ClassStatus.LIVE || !cls.session || cls.session.status !== SessionStatus.LIVE) {
      throw new BadRequestException('This classroom is not currently live');
    }

    await this.prisma.attendance.create({
      data: {
        sessionId: cls.session.id,
        userId: actor.id,
      },
    });

    await this.auditLogs.log({
      userId: actor.id,
      action: 'CLASSROOM_JOINED',
      metadata: {
        classId: cls.id,
        sessionId: cls.session.id,
      },
      ipAddress,
    });

    const isModerator = cls.teacherId === actor.id || this.isAdmin(actor);
    const tokenData = generateJaasJwt({
      roomId: cls.session.jitsiRoomId,
      userId: actor.id,
      fullName: actor.fullName,
      email: actor.email,
      isModerator,
    });

    return {
      classId: cls.id,
      sessionId: cls.session.id,
      jitsiRoomId: cls.session.jitsiRoomId,
      subjectName: cls.subject.name,
      departmentName: cls.subject.department.name,
      teacherName: cls.teacher.fullName,
      isModerator,
      ...tokenData,
    };
  }

  async monitorClassroom(classId: string, actor: RequestUser, ipAddress?: string) {
    if (!this.isAdmin(actor)) {
      throw new ForbiddenException('Only administrators can monitor live classrooms');
    }

    const cls = await this.prisma.class.findUnique({
      where: { id: classId },
      include: {
        subject: { select: { name: true, department: { select: { name: true } } } },
        teacher: { select: { id: true, fullName: true } },
        session: true,
      },
    });

    if (!cls) throw new NotFoundException('Class not found');
    if (cls.status !== ClassStatus.LIVE || !cls.session || cls.session.status !== SessionStatus.LIVE) {
      throw new BadRequestException('This classroom is not currently live');
    }

    await this.auditLogs.log({
      userId: actor.id,
      action: 'ADMIN_MONITORED_CLASSROOM',
      metadata: {
        classId: cls.id,
        sessionId: cls.session.id,
      },
      ipAddress,
    });

    const tokenData = generateJaasJwt({
      roomId: cls.session.jitsiRoomId,
      userId: actor.id,
      fullName: actor.fullName,
      email: actor.email,
      isModerator: false,
      hiddenMonitor: true,
    });

    return {
      classId: cls.id,
      sessionId: cls.session.id,
      jitsiRoomId: cls.session.jitsiRoomId,
      subjectName: cls.subject.name,
      departmentName: cls.subject.department.name,
      teacherName: cls.teacher.fullName,
      isModerator: false,
      isMonitor: true,
      ...tokenData,
    };
  }

  async leaveClassroom(sessionId: string, actor: RequestUser) {
    const openAttendance = await this.prisma.attendance.findFirst({
      where: {
        sessionId,
        userId: actor.id,
        leftAt: null,
      },
      orderBy: { joinedAt: 'desc' },
    });

    if (openAttendance) {
      await this.prisma.attendance.update({
        where: { id: openAttendance.id },
        data: { leftAt: new Date() },
      });
    }

    return { left: true };
  }

  async endClassroom(classId: string, actor: RequestUser, ipAddress?: string) {
    const cls = await this.prisma.class.findUnique({
      where: { id: classId },
      include: { session: true },
    });

    if (!cls) throw new NotFoundException('Class not found');
    if (!this.isAdmin(actor) && cls.teacherId !== actor.id) {
      throw new ForbiddenException('Only the assigned teacher or an administrator can end this lesson');
    }

    if (!cls.session) {
      throw new BadRequestException('No active classroom session found');
    }

    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.attendance.updateMany({
        where: { sessionId: cls.session.id, leftAt: null },
        data: { leftAt: now },
      }),
      this.prisma.classroomSession.update({
        where: { id: cls.session.id },
        data: { status: SessionStatus.COMPLETED, endedAt: now },
      }),
      this.prisma.class.update({
        where: { id: cls.id },
        data: { status: ClassStatus.COMPLETED },
      }),
    ]);

    await this.auditLogs.log({
      userId: actor.id,
      action: 'CLASSROOM_ENDED',
      metadata: {
        classId: cls.id,
        sessionId: cls.session.id,
      },
      ipAddress,
    });

    this.gateway.emitClassroomEnded(cls.id, cls.session.id);

    return { ended: true, sessionId: cls.session.id };
  }
}
