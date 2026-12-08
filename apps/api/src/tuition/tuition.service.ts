import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';

export interface TuitionReceiptRow {
  id: string;
  studentId: string;
  studentName?: string;
  studentEmail?: string;
  billingMonth: string;
  amountLabel: string;
  receiptData: string;
  note: string | null;
  status: string;
  createdAt: Date;
}

@Injectable()
export class TuitionService implements OnModuleInit {
  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    await this.prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS tuition_receipts (
        id UUID PRIMARY KEY,
        student_id UUID NOT NULL,
        billing_month TEXT NOT NULL,
        amount_label TEXT NOT NULL,
        receipt_data TEXT NOT NULL,
        note TEXT,
        status TEXT NOT NULL DEFAULT 'PENDING',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
  }

  async submitReceipt(
    studentId: string,
    input: {
      billingMonth?: string;
      amountLabel?: string;
      receiptData?: string;
      note?: string;
    },
  ) {
    const billingMonth = input.billingMonth?.trim();
    const amountLabel = input.amountLabel?.trim();
    const receiptData = input.receiptData?.trim();
    const note = input.note?.trim() || null;

    if (!billingMonth || !amountLabel || !receiptData) {
      throw new BadRequestException('Billing month, amount, and receipt image are required.');
    }
    if (receiptData.length > 3_000_000) {
      throw new BadRequestException('Receipt image is too large (max ~2MB).');
    }

    const id = crypto.randomUUID();
    await this.prisma.$executeRawUnsafe(
      `INSERT INTO tuition_receipts (
        id, student_id, billing_month, amount_label, receipt_data, note, status
      ) VALUES ($1::uuid, $2::uuid, $3, $4, $5, $6, 'PENDING')`,
      id,
      studentId,
      billingMonth,
      amountLabel,
      receiptData,
      note,
    );

    return { id, status: 'PENDING' };
  }

  async listForStudent(studentId: string): Promise<TuitionReceiptRow[]> {
    return this.prisma.$queryRawUnsafe<TuitionReceiptRow[]>(
      `SELECT
        id::text AS id,
        student_id::text AS "studentId",
        billing_month AS "billingMonth",
        amount_label AS "amountLabel",
        receipt_data AS "receiptData",
        note,
        status,
        created_at AS "createdAt"
      FROM tuition_receipts
      WHERE student_id = $1::uuid
      ORDER BY created_at DESC
      LIMIT 50`,
      studentId,
    );
  }

  async listAll(): Promise<TuitionReceiptRow[]> {
    return this.prisma.$queryRawUnsafe<TuitionReceiptRow[]>(`
      SELECT
        t.id::text AS id,
        t.student_id::text AS "studentId",
        u.full_name AS "studentName",
        u.email AS "studentEmail",
        t.billing_month AS "billingMonth",
        t.amount_label AS "amountLabel",
        t.receipt_data AS "receiptData",
        t.note,
        t.status,
        t.created_at AS "createdAt"
      FROM tuition_receipts t
      LEFT JOIN users u ON u.id = t.student_id
      ORDER BY t.created_at DESC
      LIMIT 200
    `);
  }

  async updateStatus(id: string, status: string) {
    if (!['PENDING', 'VERIFIED', 'REJECTED'].includes(status)) {
      throw new BadRequestException('Invalid status');
    }

    const updated = await this.prisma.$executeRawUnsafe(
      `UPDATE tuition_receipts SET status = $1 WHERE id = $2::uuid`,
      status,
      id,
    );

    if (updated === 0) {
      throw new NotFoundException('Tuition receipt not found');
    }

    return { id, status };
  }
}
