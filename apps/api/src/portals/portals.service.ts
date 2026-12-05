import { Injectable } from '@nestjs/common';
import { EnrollmentStatus } from '@eotc/database';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PortalsService {
  constructor(private readonly prisma: PrismaService) {}

  async getTeacherDashboard(teacherId: string) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);

    const [assignments, enrollments, classes] = await Promise.all([
      this.prisma.teacherAssignment.findMany({
        where: { userId: teacherId },
        include: {
          department: { select: { id: true, name: true, description: true } },
        },
      }),
      this.prisma.studentEnrollment.findMany({
        where: { teacherId, status: EnrollmentStatus.ACTIVE },
        include: {
          student: { select: { id: true, fullName: true, email: true, status: true } },
          subject: {
            select: {
              id: true,
              name: true,
              department: { select: { id: true, name: true } },
            },
          },
        },
        orderBy: { enrolledAt: 'desc' },
      }),
      this.prisma.class.findMany({
        where: { teacherId },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              department: { select: { id: true, name: true } },
            },
          },
          participants: {
            include: {
              user: { select: { id: true, fullName: true, email: true } },
            },
          },
          session: {
            include: {
              recording: {
                select: {
                  id: true,
                  status: true,
                  durationSeconds: true,
                  published: true,
                  finalizedAt: true,
                },
              },
            },
          },
        },
        orderBy: { scheduledAt: 'desc' },
        take: 50,
      }),
    ]);

    const subjectIds = Array.from(
      new Set([
        ...enrollments.map((e) => e.subject.id),
        ...classes.map((c) => c.subject.id),
      ]),
    );

    const materials = subjectIds.length
      ? await this.prisma.learningMaterial.findMany({
          where: { subjectId: { in: subjectIds } },
          include: {
            subject: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        })
      : [];

    const todayClasses = classes.filter((c) => {
      const d = new Date(c.scheduledAt);
      return d >= startOfToday && d < endOfToday;
    });

    const upcomingClasses = classes.filter((c) => new Date(c.scheduledAt) >= endOfToday);
    const pastClasses = classes.filter((c) => new Date(c.scheduledAt) < startOfToday);

    const recordings = classes
      .filter((c) => c.session?.recording)
      .map((c) => ({
        id: c.session!.recording!.id,
        classId: c.id,
        subjectName: c.subject.name,
        scheduledAt: c.scheduledAt,
        status: c.session!.recording!.status,
        durationSeconds: c.session!.recording!.durationSeconds,
        published: c.session!.recording!.published,
        finalizedAt: c.session!.recording!.finalizedAt,
      }));

    return {
      departments: assignments.map((a) => a.department),
      students: enrollments.map((e) => ({
        enrollmentId: e.id,
        student: e.student,
        subject: e.subject,
        enrolledAt: e.enrolledAt,
      })),
      todayClasses,
      upcomingClasses,
      pastClasses,
      recordings,
      materials,
    };
  }

  async getStudentDashboard(studentId: string) {
    const now = new Date();

    const [enrollments, classes] = await Promise.all([
      this.prisma.studentEnrollment.findMany({
        where: { studentId, status: EnrollmentStatus.ACTIVE },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              department: { select: { id: true, name: true } },
            },
          },
          teacher: { select: { id: true, fullName: true, email: true } },
        },
        orderBy: { enrolledAt: 'desc' },
      }),
      this.prisma.class.findMany({
        where: {
          participants: { some: { userId: studentId } },
        },
        include: {
          subject: {
            select: {
              id: true,
              name: true,
              department: { select: { id: true, name: true } },
            },
          },
          teacher: { select: { id: true, fullName: true } },
          session: {
            include: {
              recording: {
                select: {
                  id: true,
                  status: true,
                  durationSeconds: true,
                  published: true,
                  finalizedAt: true,
                },
              },
            },
          },
        },
        orderBy: { scheduledAt: 'desc' },
        take: 50,
      }),
    ]);

    const enrolledSubjectIds = enrollments.map((e) => e.subject.id);

    const materials = enrolledSubjectIds.length
      ? await this.prisma.learningMaterial.findMany({
          where: { subjectId: { in: enrolledSubjectIds } },
          include: {
            subject: { select: { id: true, name: true } },
          },
          orderBy: { createdAt: 'desc' },
        })
      : [];

    const upcomingClasses = classes.filter((c) => {
      if (c.status === 'CANCELLED' || c.status === 'COMPLETED') return false;
      if (c.status === 'LIVE') return true;
      const endTime = new Date(new Date(c.scheduledAt).getTime() + c.durationMinutes * 60 * 1000);
      return endTime >= now;
    });
    const upcomingIds = new Set(upcomingClasses.map((c) => c.id));
    const pastClasses = classes.filter((c) => !upcomingIds.has(c.id));

    // Students only see published recordings for classes they participated in
    const recordings = classes
      .filter((c) => c.session?.recording?.published)
      .map((c) => ({
        id: c.session!.recording!.id,
        classId: c.id,
        subjectName: c.subject.name,
        teacherName: c.teacher.fullName,
        scheduledAt: c.scheduledAt,
        durationSeconds: c.session!.recording!.durationSeconds,
        finalizedAt: c.session!.recording!.finalizedAt,
      }));

    return {
      enrollments: enrollments.map((e) => ({
        id: e.id,
        subject: e.subject,
        teacher: e.teacher,
        enrolledAt: e.enrolledAt,
      })),
      upcomingClasses,
      pastClasses,
      recordings,
      materials,
    };
  }

  async getStudentCatalog(studentId: string) {
    const [departments, existingEnrollments, teachers] = await Promise.all([
      this.prisma.department.findMany({
        orderBy: { name: 'asc' },
        include: {
          subjects: { orderBy: { name: 'asc' } },
          teacherAssignments: {
            include: {
              user: { select: { id: true, fullName: true, email: true, status: true } },
            },
          },
        },
      }),
      this.prisma.studentEnrollment.findMany({
        where: { studentId, status: EnrollmentStatus.ACTIVE },
        select: { subjectId: true },
      }),
      this.prisma.user.findMany({
        where: {
          status: 'ACTIVE',
          userRoles: { some: { role: { name: 'TEACHER' } } },
        },
        select: { id: true, fullName: true, email: true },
        orderBy: { fullName: 'asc' },
      }),
    ]);

    const enrolledSubjectIds = new Set(existingEnrollments.map((e) => e.subjectId));

    return {
      departments: departments.map((d) => ({
        id: d.id,
        name: d.name,
        description: d.description,
        subjects: d.subjects.map((s) => ({
          ...s,
          alreadyEnrolled: enrolledSubjectIds.has(s.id),
        })),
        teachers: d.teacherAssignments
          .filter((a) => a.user.status === 'ACTIVE')
          .map((a) => a.user),
      })),
      allTeachers: teachers,
    };
  }

  async enrollSelf(params: { studentId: string; subjectId: string; teacherId: string }) {
    const [subject, teacher] = await Promise.all([
      this.prisma.subject.findUnique({ where: { id: params.subjectId } }),
      this.prisma.user.findFirst({
        where: {
          id: params.teacherId,
          status: 'ACTIVE',
          userRoles: { some: { role: { name: 'TEACHER' } } },
        },
      }),
    ]);

    if (!subject) throw new Error('Subject not found');
    if (!teacher) throw new Error('Active teacher not found');

    return this.prisma.studentEnrollment.upsert({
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
    });
  }
}
