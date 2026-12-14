import type {
  NotificationDto,
  NotificationRecipientPreviewRequest,
  NotificationRecipientPreviewResponse,
  NotificationsListResponse,
  NotificationType,
  Principal,
  SendManualNotificationRequest,
} from "@incepto/contracts";
import {
  type Database,
  enrolments,
  notifications,
  students,
} from "@incepto/db";
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, desc, eq, inArray } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

@Injectable()
export class NotificationsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async listForPrincipal(
    principal: Pick<Principal, "id" | "role">,
  ): Promise<NotificationsListResponse> {
    let rows: Array<{
      id: string;
      studentId: string | null;
      studentName: string | null;
      userId: string | null;
      adminOnly: boolean;
      type: NotificationType;
      title: string;
      body: string;
      readAt: Date | null;
      actionUrl: string | null;
      createdAt: Date;
    }>;

    if (principal.role === "admin") {
      rows = await this.db
        .select({
          id: notifications.id,
          studentId: notifications.studentId,
          studentName: students.fullName,
          userId: notifications.userId,
          adminOnly: notifications.adminOnly,
          type: notifications.type,
          title: notifications.title,
          body: notifications.body,
          readAt: notifications.readAt,
          actionUrl: notifications.actionUrl,
          createdAt: notifications.createdAt,
        })
        .from(notifications)
        .leftJoin(students, eq(notifications.studentId, students.id))
        .orderBy(desc(notifications.createdAt))
        .limit(100);
    } else if (principal.role === "student") {
      const [own] = await this.db
        .select({ id: students.id })
        .from(students)
        .where(eq(students.userId, principal.id))
        .limit(1);
      if (!own) {
        return { items: [], unreadCount: 0 };
      }
      rows = await this.db
        .select({
          id: notifications.id,
          studentId: notifications.studentId,
          studentName: students.fullName,
          userId: notifications.userId,
          adminOnly: notifications.adminOnly,
          type: notifications.type,
          title: notifications.title,
          body: notifications.body,
          readAt: notifications.readAt,
          actionUrl: notifications.actionUrl,
          createdAt: notifications.createdAt,
        })
        .from(notifications)
        .leftJoin(students, eq(notifications.studentId, students.id))
        .where(
          and(
            eq(notifications.studentId, own.id),
            eq(notifications.adminOnly, false),
          ),
        )
        .orderBy(desc(notifications.createdAt))
        .limit(50);
    } else {
      rows = await this.db
        .select({
          id: notifications.id,
          studentId: notifications.studentId,
          studentName: students.fullName,
          userId: notifications.userId,
          adminOnly: notifications.adminOnly,
          type: notifications.type,
          title: notifications.title,
          body: notifications.body,
          readAt: notifications.readAt,
          actionUrl: notifications.actionUrl,
          createdAt: notifications.createdAt,
        })
        .from(notifications)
        .leftJoin(students, eq(notifications.studentId, students.id))
        .where(
          and(
            eq(notifications.userId, principal.id),
            eq(notifications.adminOnly, false),
          ),
        )
        .orderBy(desc(notifications.createdAt))
        .limit(50);
    }

    const items: NotificationDto[] = rows.map((row) => ({
      id: row.id,
      studentId: row.studentId,
      studentName: row.studentName ?? null,
      userId: row.userId,
      adminOnly: row.adminOnly,
      type: row.type,
      title: row.title,
      body: row.body,
      readAt: row.readAt ? row.readAt.toISOString() : null,
      actionUrl: row.actionUrl,
      createdAt: row.createdAt.toISOString(),
    }));

    return {
      items,
      unreadCount: items.filter((i) => i.readAt === null).length,
    };
  }

  async markRead(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<{ id: string; readAt: string }> {
    const [existing] = await this.db
      .select({
        id: notifications.id,
        studentId: notifications.studentId,
        userId: notifications.userId,
        adminOnly: notifications.adminOnly,
      })
      .from(notifications)
      .where(eq(notifications.id, id))
      .limit(1);

    if (!existing) {
      throw new NotFoundException(`Notification ${id} not found.`);
    }

    if (principal.role === "student") {
      const [own] = await this.db
        .select({ id: students.id })
        .from(students)
        .where(eq(students.userId, principal.id))
        .limit(1);
      if (!own || existing.studentId !== own.id || existing.adminOnly) {
        throw new NotFoundException(`Notification ${id} not found.`);
      }
    } else if (
      principal.role === "mentor" &&
      (existing.userId !== principal.id || existing.adminOnly)
    ) {
      throw new NotFoundException(`Notification ${id} not found.`);
    }

    const now = new Date();
    await this.db
      .update(notifications)
      .set({ readAt: now })
      .where(eq(notifications.id, id));

    return { id, readAt: now.toISOString() };
  }

  async resolveRecipients(input: {
    target: "student" | "cohort" | "all_active";
    studentId?: string;
    cohortId?: string;
  }): Promise<
    Array<{
      studentId: string;
      userId: string | null;
      fullName: string;
      studentCode: string;
    }>
  > {
    if (input.target === "student") {
      if (!input.studentId) {
        throw new BadRequestException("studentId is required.");
      }
      const [student] = await this.db
        .select({
          studentId: students.id,
          userId: students.userId,
          fullName: students.fullName,
          studentCode: students.studentCode,
        })
        .from(students)
        .where(eq(students.id, input.studentId))
        .limit(1);
      return student ? [student] : [];
    }

    if (input.target === "cohort") {
      if (!input.cohortId) {
        throw new BadRequestException("cohortId is required.");
      }
      const rows = await this.db
        .select({
          studentId: students.id,
          userId: students.userId,
          fullName: students.fullName,
          studentCode: students.studentCode,
        })
        .from(enrolments)
        .innerJoin(students, eq(enrolments.studentId, students.id))
        .where(
          and(
            eq(enrolments.cohortId, input.cohortId),
            inArray(enrolments.status, ["active", "reactivated"]),
          ),
        );
      return rows;
    }

    return this.db
      .select({
        studentId: students.id,
        userId: students.userId,
        fullName: students.fullName,
        studentCode: students.studentCode,
      })
      .from(enrolments)
      .innerJoin(students, eq(enrolments.studentId, students.id))
      .where(inArray(enrolments.status, ["active", "reactivated"]));
  }

  async previewRecipients(
    input: NotificationRecipientPreviewRequest,
  ): Promise<NotificationRecipientPreviewResponse> {
    const rows = await this.resolveRecipients({
      target: input.target,
      ...(input.studentId ? { studentId: input.studentId } : {}),
      ...(input.cohortId ? { cohortId: input.cohortId } : {}),
    });
    const unique = Array.from(
      new Map(rows.map((r) => [r.studentId, r])).values(),
    );
    return {
      count: unique.length,
      recipients: unique.map((r) => ({
        studentId: r.studentId,
        fullName: r.fullName,
        studentCode: r.studentCode,
      })),
    };
  }

  async sendManual(input: SendManualNotificationRequest): Promise<number> {
    const rows = await this.resolveRecipients({
      target: input.target,
      ...(input.studentId ? { studentId: input.studentId } : {}),
      ...(input.cohortId ? { cohortId: input.cohortId } : {}),
    });
    const unique = Array.from(
      new Map(rows.map((r) => [r.studentId, r])).values(),
    );
    if (unique.length === 0) {
      return 0;
    }

    await this.db.insert(notifications).values(
      unique.map((r) => ({
        studentId: r.studentId,
        userId: r.userId,
        adminOnly: false,
        type: "admin_manual" as const,
        title: input.title,
        body: input.body,
        actionUrl: input.actionUrl ?? "/scholars",
      })),
    );
    return unique.length;
  }

  async emitNotification(input: {
    studentId: string | null;
    userId?: string | null;
    adminOnly: boolean;
    type: NotificationType;
    title: string;
    body: string;
    actionUrl?: string | null;
  }): Promise<void> {
    let resolvedUserId = input.userId ?? null;
    if (!resolvedUserId && input.studentId && !input.adminOnly) {
      const [stu] = await this.db
        .select({ userId: students.userId })
        .from(students)
        .where(eq(students.id, input.studentId))
        .limit(1);
      resolvedUserId = stu?.userId ?? null;
    }

    await this.db.insert(notifications).values({
      studentId: input.studentId,
      userId: resolvedUserId,
      adminOnly: input.adminOnly,
      type: input.type,
      title: input.title,
      body: input.body,
      actionUrl: input.actionUrl ?? null,
    });
  }
}
