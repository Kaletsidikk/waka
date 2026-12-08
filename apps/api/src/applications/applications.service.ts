import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

export interface RegistrationApplicationRow {
  id: string;
  fullName: string;
  telegramPhone: string;
  email: string | null;
  gender: string;
  address: string;
  previousEducation: string;
  desiredSubject: string;
  learningMethod: string;
  paymentAbility: string;
  scholarshipReason: string | null;
  receiptData: string | null;
  status: string;
  createdAt: Date;
}

@Injectable()
export class ApplicationsService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS registration_applications (
        id UUID PRIMARY KEY,
        full_name TEXT NOT NULL,
        telegram_phone TEXT NOT NULL,
        email TEXT,
        gender TEXT NOT NULL,
        address TEXT NOT NULL,
        previous_education TEXT NOT NULL,
        desired_subject TEXT NOT NULL,
        learning_method TEXT NOT NULL,
        payment_ability TEXT NOT NULL,
        scholarship_reason TEXT,
        receipt_data TEXT,
        status TEXT NOT NULL DEFAULT 'PENDING',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    await this.prisma.$executeRawUnsafe(`
      ALTER TABLE registration_applications
      ADD COLUMN IF NOT EXISTS receipt_data TEXT;
    `);
    await this.prisma.$executeRawUnsafe(`
      ALTER TABLE registration_applications
      ADD COLUMN IF NOT EXISTS scholarship_reason TEXT;
    `);
  }

  async create(input: {
    fullName?: string;
    telegramPhone?: string;
    email?: string;
    gender?: string;
    address?: string;
    previousEducation?: string;
    desiredSubject?: string;
    learningMethod?: string;
    paymentAbility?: string;
    scholarshipReason?: string;
    receiptData?: string;
  }) {
    const fullName = input.fullName?.trim();
    const telegramPhone = input.telegramPhone?.trim();
    const gender = input.gender?.trim();
    const address = input.address?.trim();
    const previousEducation = input.previousEducation?.trim();
    const desiredSubject = input.desiredSubject?.trim();
    const learningMethod = input.learningMethod?.trim();
    const paymentAbility = input.paymentAbility?.trim();
    const scholarshipReason = input.scholarshipReason?.trim() || null;
    const email = input.email?.trim() || null;
    const receiptData = input.receiptData?.trim() || null;

    if (receiptData && receiptData.length > 3_000_000) {
      throw new BadRequestException('Receipt image is too large (max ~2MB).');
    }

    if (
      !fullName ||
      !telegramPhone ||
      !gender ||
      !address ||
      !previousEducation ||
      !desiredSubject ||
      !learningMethod ||
      !paymentAbility
    ) {
      throw new BadRequestException('All required registration fields must be filled.');
    }

    if (paymentAbility.includes('ነፃ') && !scholarshipReason) {
      throw new BadRequestException(
        'Please provide a brief explanation and reference for free scholarship verification.',
      );
    }

    const id = crypto.randomUUID();
    await this.prisma.$executeRawUnsafe(
      `INSERT INTO registration_applications (
        id, full_name, telegram_phone, email, gender, address,
        previous_education, desired_subject, learning_method, payment_ability, scholarship_reason, receipt_data, status
      ) VALUES ($1::uuid, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'PENDING')`,
      id,
      fullName,
      telegramPhone,
      email,
      gender,
      address,
      previousEducation,
      desiredSubject,
      learningMethod,
      paymentAbility,
      scholarshipReason,
      receiptData,
    );

    return { id, status: 'PENDING' };
  }

  async listSubjects() {
    const subjects = await this.prisma.subject.findMany({
      orderBy: { name: 'asc' },
      include: {
        department: { select: { name: true } },
      },
    });
    return subjects.map((s) => ({
      id: s.id,
      name: s.name,
      departmentName: s.department.name,
    }));
  }

  async listAll(): Promise<RegistrationApplicationRow[]> {
    return this.prisma.$queryRawUnsafe<RegistrationApplicationRow[]>(`
      SELECT
        id::text AS id,
        full_name AS "fullName",
        telegram_phone AS "telegramPhone",
        email,
        gender,
        address,
        previous_education AS "previousEducation",
        desired_subject AS "desiredSubject",
        learning_method AS "learningMethod",
        payment_ability AS "paymentAbility",
        scholarship_reason AS "scholarshipReason",
        receipt_data AS "receiptData",
        status,
        created_at AS "createdAt"
      FROM registration_applications
      ORDER BY created_at DESC
      LIMIT 200
    `);
  }

  async updateStatus(id: string, status: string) {
    if (!['PENDING', 'APPROVED', 'REJECTED'].includes(status)) {
      throw new BadRequestException('Invalid status');
    }

    const updated = await this.prisma.$executeRawUnsafe(
      `UPDATE registration_applications SET status = $1 WHERE id = $2::uuid`,
      status,
      id,
    );

    if (updated === 0) {
      throw new NotFoundException('Application not found');
    }

    return { id, status };
  }
}
