import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { RecordingStatus, SessionStatus } from '@eotc/database';
import { RoleName } from '@eotc/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ClassroomsGateway } from '../classrooms/classrooms.gateway';
import { RequestUser } from '../auth/current-user.decorator';
import {
  deleteFromB2,
  getB2SignedDownloadUrl,
  isB2Configured,
  uploadToB2,
} from '../common/b2-storage.util';

@Injectable()
export class RecordingsService {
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

  private async verifySessionAccess(sessionId: string, actor: RequestUser) {
    const session = await this.prisma.classroomSession.findUnique({
      where: { id: sessionId },
      include: {
        class: { select: { id: true, teacherId: true } },
        recording: true,
      },
    });

    if (!session) throw new NotFoundException('Classroom session not found');
    if (!this.isAdmin(actor) && session.class.teacherId !== actor.id) {
      throw new ForbiddenException('Only the assigned teacher or an admin can manage recording');
    }
    return session;
  }

  async startRecording(sessionId: string, actor: RequestUser, ipAddress?: string) {
    const session = await this.verifySessionAccess(sessionId, actor);
    if (session.status !== SessionStatus.LIVE) {
      throw new BadRequestException('Recording can only start while the classroom session is LIVE');
    }

    const recording = await this.prisma.recording.upsert({
      where: { sessionId },
      update: { status: RecordingStatus.RECORDING, published: false },
      create: {
        sessionId,
        status: RecordingStatus.RECORDING,
        published: false,
      },
    });

    await this.auditLogs.log({
      userId: actor.id,
      action: 'RECORDING_STARTED',
      metadata: { recordingId: recording.id, sessionId, classId: session.class.id },
      ipAddress,
    });

    this.gateway.emitRecordingState(session.class.id, {
      status: RecordingStatus.RECORDING,
      recordingId: recording.id,
    });

    return recording;
  }

  async uploadAndFinalize(params: {
    sessionId: string;
    actor: RequestUser;
    fileBuffer: Buffer;
    mimeType: string;
    durationSeconds?: number;
    ipAddress?: string;
  }) {
    const session = await this.verifySessionAccess(params.sessionId, params.actor);

    const recording = await this.prisma.recording.upsert({
      where: { sessionId: params.sessionId },
      update: { status: RecordingStatus.UPLOADING },
      create: {
        sessionId: params.sessionId,
        status: RecordingStatus.UPLOADING,
        published: false,
      },
    });

    this.gateway.emitRecordingState(session.class.id, {
      status: RecordingStatus.UPLOADING,
      recordingId: recording.id,
    });

    try {
      const storageRef = await this.storeRecordingFile(
        params.sessionId,
        params.fileBuffer,
        params.mimeType,
      );

      const finalizedAt = new Date();
      const retentionUntil = new Date(finalizedAt.getTime() + 365 * 24 * 60 * 60 * 1000);

      const finalized = await this.prisma.recording.update({
        where: { id: recording.id },
        data: {
          storageRef,
          status: RecordingStatus.FINALIZED,
          durationSeconds: params.durationSeconds ?? null,
          finalizedAt,
          published: true,
          retentionUntil,
        },
      });

      await this.auditLogs.log({
        userId: params.actor.id,
        action: 'RECORDING_FINALIZED',
        metadata: {
          recordingId: finalized.id,
          sessionId: params.sessionId,
          storageRef,
          durationSeconds: params.durationSeconds ?? null,
        },
        ipAddress: params.ipAddress,
      });

      this.gateway.emitRecordingState(session.class.id, {
        status: RecordingStatus.FINALIZED,
        recordingId: finalized.id,
      });

      return finalized;
    } catch (err) {
      await this.prisma.recording.update({
        where: { id: recording.id },
        data: { status: RecordingStatus.FAILED, published: false },
      });

      await this.auditLogs.log({
        userId: params.actor.id,
        action: 'RECORDING_FAILED',
        metadata: {
          recordingId: recording.id,
          sessionId: params.sessionId,
          reason: err instanceof Error ? err.message : 'Upload failed',
        },
        ipAddress: params.ipAddress,
      });

      this.gateway.emitRecordingState(session.class.id, {
        status: RecordingStatus.FAILED,
        recordingId: recording.id,
      });

      throw err;
    }
  }

  async markFailed(sessionId: string, actor: RequestUser, reason: string, ipAddress?: string) {
    const session = await this.verifySessionAccess(sessionId, actor);

    const recording = await this.prisma.recording.upsert({
      where: { sessionId },
      update: { status: RecordingStatus.FAILED, published: false },
      create: {
        sessionId,
        status: RecordingStatus.FAILED,
        published: false,
      },
    });

    await this.auditLogs.log({
      userId: actor.id,
      action: 'RECORDING_FAILED',
      metadata: {
        recordingId: recording.id,
        sessionId,
        classId: session.class.id,
        reason,
      },
      ipAddress,
    });

    this.gateway.emitRecordingState(session.class.id, {
      status: RecordingStatus.FAILED,
      recordingId: recording.id,
    });

    return recording;
  }

  async listRecordings(actor: RequestUser) {
    if (this.isAdmin(actor)) {
      return this.prisma.recording.findMany({
        orderBy: { createdAt: 'desc' },
        take: 100,
        include: {
          session: {
            include: {
              class: {
                include: {
                  subject: { select: { id: true, name: true } },
                  teacher: { select: { id: true, fullName: true } },
                },
              },
            },
          },
        },
      });
    }

    if (actor.roles.includes(RoleName.TEACHER)) {
      return this.prisma.recording.findMany({
        where: {
          session: { class: { teacherId: actor.id } },
        },
        orderBy: { createdAt: 'desc' },
        include: {
          session: {
            include: {
              class: {
                include: {
                  subject: { select: { id: true, name: true } },
                  teacher: { select: { id: true, fullName: true } },
                },
              },
            },
          },
        },
      });
    }

    return this.prisma.recording.findMany({
      where: {
        published: true,
        session: {
          class: {
            participants: { some: { userId: actor.id } },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      include: {
        session: {
          include: {
            class: {
              include: {
                subject: { select: { id: true, name: true } },
                teacher: { select: { id: true, fullName: true } },
              },
            },
          },
        },
      },
    });
  }

  private signLocalToken(recordingId: string, userId: string, expiresAtMs: number): string {
    const secret = process.env.SESSION_SECRET || 'dev-recording-secret';
    const payload = `${recordingId}:${userId}:${expiresAtMs}`;
    const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    return Buffer.from(`${payload}:${sig}`).toString('base64url');
  }

  verifyLocalToken(recordingId: string, token: string): boolean {
    try {
      const decoded = Buffer.from(token, 'base64url').toString('utf8');
      const parts = decoded.split(':');
      if (parts.length !== 4) return false;
      const [recId, userId, expStr, sig] = parts;
      if (recId !== recordingId) return false;
      const exp = Number(expStr);
      if (!Number.isFinite(exp) || exp <= Date.now()) return false;
      const secret = process.env.SESSION_SECRET || 'dev-recording-secret';
      const expected = crypto
        .createHmac('sha256', secret)
        .update(`${recId}:${userId}:${expStr}`)
        .digest('hex');
      return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
    } catch {
      return false;
    }
  }

  async getSignedPlaybackUrl(
    recordingId: string,
    actor: RequestUser,
    baseApiUrl: string,
    ipAddress?: string,
  ) {
    const rec = await this.prisma.recording.findUnique({
      where: { id: recordingId },
      include: {
        session: {
          include: {
            class: {
              include: { participants: true },
            },
          },
        },
      },
    });

    if (!rec || !rec.storageRef) {
      throw new NotFoundException('Recording not found or not yet uploaded');
    }

    const isAdmin = this.isAdmin(actor);
    const isTeacher = rec.session.class.teacherId === actor.id;
    const isStudentParticipant = rec.session.class.participants.some(
      (p) => p.userId === actor.id,
    );

    if (!isAdmin && !isTeacher && !(isStudentParticipant && rec.published)) {
      throw new ForbiddenException('You are not authorized to access this recording');
    }

    if (!rec.published && !isAdmin && !isTeacher) {
      throw new ForbiddenException('Recording is not published yet');
    }

    if (isAdmin) {
      await this.auditLogs.log({
        userId: actor.id,
        action: 'ADMIN_ACCESSED_RECORDING',
        metadata: { recordingId: rec.id, sessionId: rec.sessionId },
        ipAddress,
      });
    }

    const expiresInSeconds = 900; // 15 minutes

    if (rec.storageRef.startsWith('b2://')) {
      const url = await getB2SignedDownloadUrl(rec.storageRef, expiresInSeconds);
      return { url, expiresInSeconds };
    }

    if (rec.storageRef.startsWith('supabase://')) {
      const supabaseUrl = process.env.SUPABASE_URL?.trim();
      const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
      const withoutScheme = rec.storageRef.replace('supabase://', '');
      const slashIdx = withoutScheme.indexOf('/');
      const bucket = withoutScheme.slice(0, slashIdx);
      const objectPath = withoutScheme.slice(slashIdx + 1);

      const res = await fetch(
        `${supabaseUrl}/storage/v1/object/sign/${bucket}/${objectPath}`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ expiresIn: expiresInSeconds }),
        },
      );

      if (!res.ok) {
        throw new Error(`Failed to sign Supabase playback URL (${res.status})`);
      }

      const data = (await res.json()) as { signedURL?: string; signedUrl?: string };
      const signedPath = data.signedURL || data.signedUrl;
      const url = signedPath?.startsWith('http')
        ? signedPath
        : `${supabaseUrl}/storage/v1${signedPath}`;

      return { url, expiresInSeconds };
    }

    const expiresAtMs = Date.now() + expiresInSeconds * 1000;
    const token = this.signLocalToken(rec.id, actor.id, expiresAtMs);
    return {
      url: `${baseApiUrl}/recordings/${rec.id}/stream?token=${encodeURIComponent(token)}`,
      expiresInSeconds,
    };
  }

  getLocalRecordingPath(sessionId: string): string {
    return path.resolve(process.cwd(), 'storage', 'recordings', `${sessionId}.webm`);
  }

  async findRecordingSessionId(recordingId: string): Promise<string> {
    const rec = await this.prisma.recording.findUnique({ where: { id: recordingId } });
    if (!rec) throw new NotFoundException('Recording not found');
    return rec.sessionId;
  }

  async deleteRecording(recordingId: string, actor: RequestUser, ipAddress?: string) {
    if (!this.isAdmin(actor)) {
      throw new ForbiddenException('Only administrators can delete recordings');
    }

    const rec = await this.prisma.recording.findUnique({ where: { id: recordingId } });
    if (!rec) throw new NotFoundException('Recording not found');

    if (rec.storageRef?.startsWith('local://')) {
      const filePath = this.getLocalRecordingPath(rec.sessionId);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } else if (rec.storageRef?.startsWith('b2://')) {
      await deleteFromB2(rec.storageRef);
    } else if (rec.storageRef?.startsWith('supabase://')) {
      const supabaseUrl = process.env.SUPABASE_URL?.trim();
      const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
      const withoutScheme = rec.storageRef.replace('supabase://', '');
      const slashIdx = withoutScheme.indexOf('/');
      const bucket = withoutScheme.slice(0, slashIdx);
      const objectPath = withoutScheme.slice(slashIdx + 1);
      if (supabaseUrl && supabaseKey) {
        await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${supabaseKey}` },
        }).catch(() => {});
      }
    }

    await this.prisma.recording.delete({ where: { id: recordingId } });

    await this.auditLogs.log({
      userId: actor.id,
      action: 'RECORDING_DELETED',
      metadata: { recordingId, sessionId: rec.sessionId },
      ipAddress,
    });

    return { deleted: true };
  }

  private async storeRecordingFile(
    sessionId: string,
    buffer: Buffer,
    mimeType: string,
  ): Promise<string> {
    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const bucket = process.env.SUPABASE_BUCKET?.trim() || 'eotc-private';

    const objectPath = `recordings/${sessionId}.webm`;

    if (isB2Configured()) {
      return uploadToB2(objectPath, buffer, mimeType || 'video/webm');
    }

    if (supabaseUrl && supabaseKey) {
      const res = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': mimeType || 'video/webm',
          'x-upsert': 'true',
        },
        body: new Uint8Array(buffer),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Supabase upload failed (${res.status}): ${errText}`);
      }

      return `supabase://${bucket}/${objectPath}`;
    }

    // Local private storage fallback (outside public web root)
    const dir = path.resolve(process.cwd(), 'storage', 'recordings');
    fs.mkdirSync(dir, { recursive: true });
    const filePath = path.join(dir, `${sessionId}.webm`);
    fs.writeFileSync(filePath, buffer);
    return `local://${objectPath}`;
  }
}
