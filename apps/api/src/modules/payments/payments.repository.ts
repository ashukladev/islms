import type {
  PaymentListItemDto,
  PaymentsOverviewResponse,
  Principal,
  RecordPaymentRequest,
} from "@incepto/contracts";
import {
  type Database,
  enrolments,
  notifications,
  paymentRecords,
  programmes,
  students,
} from "@incepto/db";
import { Inject, Injectable, NotFoundException } from "@nestjs/common";
import { and, desc, eq, lt } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

function buildInvoiceNo(
  studentCode: string,
  instalmentNo: number,
  now: Date,
): string {
  const year = now.getUTCFullYear();
  const seqMatch = studentCode.match(/(\d+)$/);
  const seq = seqMatch?.[1] ?? "0001";
  const letter = String.fromCharCode(64 + Math.max(1, instalmentNo));
  return `INV-${year}-${seq}-${letter}`;
}

function getQuarterStart(now: Date): Date {
  const quarterMonth = Math.floor(now.getUTCMonth() / 3) * 3;
  return new Date(Date.UTC(now.getUTCFullYear(), quarterMonth, 1));
}

@Injectable()
export class PaymentsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async listOverview(now = new Date()): Promise<PaymentsOverviewResponse> {
    const rows = await this.db
      .select({
        id: paymentRecords.id,
        enrolmentId: paymentRecords.enrolmentId,
        studentId: paymentRecords.studentId,
        studentName: students.fullName,
        studentCode: students.studentCode,
        programmeName: programmes.name,
        paymentPlan: enrolments.paymentPlan,
        instalmentNo: paymentRecords.instalmentNo,
        amountDue: paymentRecords.amountDue,
        amountPaid: paymentRecords.amountPaid,
        currency: paymentRecords.currency,
        dueDate: paymentRecords.dueDate,
        paidAt: paymentRecords.paidAt,
        status: paymentRecords.status,
        paymentMode: paymentRecords.paymentMode,
        invoiceNo: paymentRecords.invoiceNo,
        notes: paymentRecords.notes,
      })
      .from(paymentRecords)
      .innerJoin(students, eq(paymentRecords.studentId, students.id))
      .innerJoin(enrolments, eq(paymentRecords.enrolmentId, enrolments.id))
      .innerJoin(programmes, eq(enrolments.programmeId, programmes.id))
      .orderBy(desc(paymentRecords.dueDate), paymentRecords.instalmentNo);

    const quarterStart = getQuarterStart(now);
    let receivedQuarterInr = 0;
    let pendingInr = 0;
    let overdueInr = 0;
    let overdueCount = 0;
    const payingStudents = new Set<string>();

    const records: PaymentListItemDto[] = rows.map((row) => {
      if (row.status === "paid" && row.paidAt && row.paidAt >= quarterStart) {
        receivedQuarterInr += row.amountPaid;
      }
      if (row.status === "pending") {
        pendingInr += Math.max(0, row.amountDue - row.amountPaid);
        payingStudents.add(row.studentId);
      }
      if (row.status === "overdue") {
        overdueInr += Math.max(0, row.amountDue - row.amountPaid);
        overdueCount += 1;
        payingStudents.add(row.studentId);
      }
      if (row.status === "paid") {
        payingStudents.add(row.studentId);
      }

      return {
        id: row.id,
        enrolmentId: row.enrolmentId,
        studentId: row.studentId,
        studentName: row.studentName,
        studentCode: row.studentCode,
        programmeName: row.programmeName,
        paymentPlan: row.paymentPlan,
        instalmentNo: row.instalmentNo,
        amountDue: row.amountDue,
        amountPaid: row.amountPaid,
        currency: row.currency,
        dueDate: String(row.dueDate),
        paidAt: row.paidAt ? row.paidAt.toISOString() : null,
        status: row.status,
        paymentMode: row.paymentMode,
        invoiceNo: row.invoiceNo,
        notes: row.notes,
      };
    });

    return {
      kpis: {
        receivedQuarterInr,
        pendingInr,
        overdueInr,
        overdueCount,
        activePayingStudents: payingStudents.size,
      },
      records,
    };
  }

  async recordPayment(
    id: string,
    input: RecordPaymentRequest,
    actor: Pick<Principal, "id" | "role">,
    now = new Date(),
  ): Promise<PaymentListItemDto> {
    const [existing] = await this.db
      .select({
        id: paymentRecords.id,
        amountDue: paymentRecords.amountDue,
        instalmentNo: paymentRecords.instalmentNo,
        invoiceNo: paymentRecords.invoiceNo,
        studentCode: students.studentCode,
      })
      .from(paymentRecords)
      .innerJoin(students, eq(paymentRecords.studentId, students.id))
      .where(eq(paymentRecords.id, id))
      .limit(1);

    if (!existing) {
      throw new NotFoundException(`Payment record ${id} not found.`);
    }

    const nextStatus = input.waive
      ? "waived"
      : input.amountPaid >= existing.amountDue
        ? "paid"
        : "pending";

    const invoiceNo =
      existing.invoiceNo ??
      buildInvoiceNo(existing.studentCode, existing.instalmentNo, now);

    const paidAt = input.waive
      ? null
      : input.paidAt
        ? new Date(input.paidAt)
        : now;

    await this.db
      .update(paymentRecords)
      .set({
        amountPaid: input.waive ? 0 : input.amountPaid,
        status: nextStatus,
        paymentMode: input.paymentMode ?? null,
        paidAt,
        invoiceNo,
        notes: input.notes ?? null,
        recordedBy: actor.id,
        updatedAt: now,
      })
      .where(eq(paymentRecords.id, id));

    const overview = await this.listOverview(now);
    const updated = overview.records.find((r) => r.id === id);
    if (!updated) {
      throw new NotFoundException(`Payment record ${id} not found.`);
    }
    return updated;
  }

  async markOverduePayments(now = new Date()): Promise<number> {
    const todayIso = now.toISOString().slice(0, 10);
    const candidates = await this.db
      .select({
        id: paymentRecords.id,
        studentId: paymentRecords.studentId,
        studentName: students.fullName,
        instalmentNo: paymentRecords.instalmentNo,
        amountDue: paymentRecords.amountDue,
      })
      .from(paymentRecords)
      .innerJoin(students, eq(paymentRecords.studentId, students.id))
      .where(
        and(
          eq(paymentRecords.status, "pending"),
          lt(paymentRecords.dueDate, todayIso),
        ),
      );

    if (candidates.length === 0) {
      return 0;
    }

    for (const item of candidates) {
      await this.db
        .update(paymentRecords)
        .set({ status: "overdue", updatedAt: now })
        .where(eq(paymentRecords.id, item.id));

      await this.db.insert(notifications).values({
        studentId: item.studentId,
        userId: null,
        adminOnly: true,
        type: "payment_due",
        title: `Overdue payment: ${item.studentName}`,
        body: `Instalment #${item.instalmentNo} (₹${item.amountDue}) is now overdue.`,
        actionUrl: "/admin/payments",
      });
    }

    return candidates.length;
  }
}
