import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';
import { EnrollmentStatus } from '@eotc/database';
import { RoleName } from '@eotc/shared-types';
import { PrismaService } from '../prisma/prisma.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { RequestUser } from '../auth/current-user.decorator';
import {
  deleteFromB2,
  getB2SignedDownloadUrl,
  isB2Configured,
  uploadToB2,
} from '../common/b2-storage.util';

@Injectable()
export class MaterialsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLogs: AuditLogsService,
  ) {}

  private isAdmin(user: RequestUser): boolean {
    return (
      user.roles.includes(RoleName.SUPER_ADMIN) ||
      user.roles.includes(RoleName.SCHOOL_ADMIN)
    );
  }

  async listMaterials(actor: RequestUser) {
    if (this.isAdmin(actor) || actor.roles.includes(RoleName.TEACHER)) {
      return this.prisma.learningMaterial.findMany({
        orderBy: { createdAt: 'desc' },
        include: {
          subject: {
            select: { id: true, name: true, department: { select: { id: true, name: true } } },
          },
          uploader: { select: { id: true, fullName: true } },
        },
      });
    }

    const enrollments = await this.prisma.studentEnrollment.findMany({
      where: { studentId: actor.id, status: EnrollmentStatus.ACTIVE },
      select: { subjectId: true },
    });
    const subjectIds = enrollments.map((e) => e.subjectId);

    return this.prisma.learningMaterial.findMany({
      where: { subjectId: { in: subjectIds } },
      orderBy: { createdAt: 'desc' },
      include: {
        subject: {
          select: { id: true, name: true, department: { select: { id: true, name: true } } },
        },
        uploader: { select: { id: true, fullName: true } },
      },
    });
  }

  async uploadMaterial(params: {
    actor: RequestUser;
    subjectId: string;
    title: string;
    originalName: string;
    mimeType: string;
    buffer: Buffer;
    ipAddress?: string;
  }) {
    const subject = await this.prisma.subject.findUnique({ where: { id: params.subjectId } });
    if (!subject) throw new NotFoundException('Subject not found');

    const safeExt = path.extname(params.originalName || '').replace(/[^a-zA-Z0-9.]/g, '') || '.bin';
    const fileId = crypto.randomUUID();
    const objectPath = `materials/${fileId}${safeExt}`;

    const supabaseUrl = process.env.SUPABASE_URL?.trim();
    const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const bucket = process.env.SUPABASE_BUCKET?.trim() || 'eotc-private';

    let storageRef: string;

    if (isB2Configured()) {
      storageRef = await uploadToB2(
        objectPath,
        params.buffer,
        params.mimeType || 'application/octet-stream',
      );
    } else if (supabaseUrl && supabaseKey) {
      const res = await fetch(`${supabaseUrl}/storage/v1/object/${bucket}/${objectPath}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': params.mimeType || 'application/octet-stream',
          'x-upsert': 'true',
        },
        body: new Uint8Array(params.buffer),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Supabase material upload failed (${res.status}): ${text}`);
      }
      storageRef = `supabase://${bucket}/${objectPath}`;
    } else {
      const dir = path.resolve(process.cwd(), 'storage', 'materials');
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, `${fileId}${safeExt}`), params.buffer);
      storageRef = `local://${objectPath}`;
    }

    const material = await this.prisma.learningMaterial.create({
      data: {
        subjectId: params.subjectId,
        title: params.title.trim(),
        storageRef,
        mimeType: params.mimeType || 'application/octet-stream',
        uploadedBy: params.actor.id,
      },
      include: {
        subject: { select: { id: true, name: true } },
      },
    });

    await this.auditLogs.log({
      userId: params.actor.id,
      action: 'MATERIAL_UPLOADED',
      metadata: { materialId: material.id, subjectId: params.subjectId, title: material.title },
      ipAddress: params.ipAddress,
    });

    return material;
  }

  private signLocalToken(materialId: string, userId: string, expiresAtMs: number): string {
    const secret = process.env.SESSION_SECRET || 'dev-material-secret';
    const payload = `${materialId}:${userId}:${expiresAtMs}`;
    const sig = crypto.createHmac('sha256', secret).update(payload).digest('hex');
    return Buffer.from(`${payload}:${sig}`).toString('base64url');
  }

  verifyLocalToken(materialId: string, token: string): boolean {
    try {
      const decoded = Buffer.from(token, 'base64url').toString('utf8');
      const parts = decoded.split(':');
      if (parts.length !== 4) return false;
      const [matId, userId, expStr, sig] = parts;
      if (matId !== materialId) return false;
      const exp = Number(expStr);
      if (!Number.isFinite(exp) || exp <= Date.now()) return false;
      const secret = process.env.SESSION_SECRET || 'dev-material-secret';
      const expected = crypto
        .createHmac('sha256', secret)
        .update(`${matId}:${userId}:${expStr}`)
        .digest('hex');
      return crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
    } catch {
      return false;
    }
  }

  async getSignedDownloadUrl(materialId: string, actor: RequestUser, baseApiUrl: string) {
    const mat = await this.prisma.learningMaterial.findUnique({ where: { id: materialId } });
    if (!mat) throw new NotFoundException('Learning material not found');

    if (!this.isAdmin(actor) && !actor.roles.includes(RoleName.TEACHER)) {
      const enrollment = await this.prisma.studentEnrollment.findUnique({
        where: {
          studentId_subjectId: { studentId: actor.id, subjectId: mat.subjectId },
        },
      });
      if (!enrollment || enrollment.status !== EnrollmentStatus.ACTIVE) {
        throw new ForbiddenException('You are not enrolled in this subject');
      }
    }

    const expiresInSeconds = 900;

    if (mat.storageRef.startsWith('b2://')) {
      const url = await getB2SignedDownloadUrl(mat.storageRef, expiresInSeconds);
      return { url, expiresInSeconds };
    }

    if (mat.storageRef.startsWith('supabase://')) {
      const supabaseUrl = process.env.SUPABASE_URL?.trim();
      const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
      const withoutScheme = mat.storageRef.replace('supabase://', '');
      const slashIdx = withoutScheme.indexOf('/');
      const bucket = withoutScheme.slice(0, slashIdx);
      const objectPath = withoutScheme.slice(slashIdx + 1);

      const res = await fetch(`${supabaseUrl}/storage/v1/object/sign/${bucket}/${objectPath}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ expiresIn: expiresInSeconds }),
      });

      if (!res.ok) throw new Error(`Failed to sign Supabase material URL (${res.status})`);
      const data = (await res.json()) as { signedURL?: string; signedUrl?: string };
      const signedPath = data.signedURL || data.signedUrl;
      const url = signedPath?.startsWith('http')
        ? signedPath
        : `${supabaseUrl}/storage/v1${signedPath}`;

      return { url, expiresInSeconds };
    }

    const expiresAtMs = Date.now() + expiresInSeconds * 1000;
    const token = this.signLocalToken(mat.id, actor.id, expiresAtMs);
    return {
      url: `${baseApiUrl}/materials/${mat.id}/stream?token=${encodeURIComponent(token)}`,
      expiresInSeconds,
    };
  }

  async getLocalMaterialFile(materialId: string) {
    const mat = await this.prisma.learningMaterial.findUnique({ where: { id: materialId } });
    if (!mat || !mat.storageRef.startsWith('local://')) {
      throw new NotFoundException('Local material file not found');
    }
    const rel = mat.storageRef.replace('local://', '');
    return {
      filePath: path.resolve(process.cwd(), 'storage', rel),
      mimeType: mat.mimeType,
      title: mat.title,
    };
  }

  async deleteMaterial(materialId: string, actor: RequestUser, ipAddress?: string) {
    const mat = await this.prisma.learningMaterial.findUnique({ where: { id: materialId } });
    if (!mat) throw new NotFoundException('Learning material not found');

    if (mat.storageRef.startsWith('local://')) {
      const rel = mat.storageRef.replace('local://', '');
      const filePath = path.resolve(process.cwd(), 'storage', rel);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } else if (mat.storageRef.startsWith('b2://')) {
      await deleteFromB2(mat.storageRef);
    }

    await this.prisma.learningMaterial.delete({ where: { id: materialId } });

    await this.auditLogs.log({
      userId: actor.id,
      action: 'MATERIAL_DELETED',
      metadata: { materialId, title: mat.title },
      ipAddress,
    });

    return { deleted: true };
  }
}
