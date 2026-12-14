import type {
  CreateScholarVaultItemRequest,
  Principal,
  ScholarVaultItemDto,
  ScholarVaultListResponse,
} from "@incepto/contracts";
import {
  cohorts,
  type Database,
  documents,
  enrolments,
  mentoringSessions,
  scholarVaultItems,
  students,
  users,
} from "@incepto/db";
import {
  BadRequestException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

@Injectable()
export class ScholarVaultRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  private async hasMentorAccessToStudent(
    mentorUserId: string,
    studentId: string,
  ): Promise<boolean> {
    const rows = await this.db
      .select({
        mentorId: enrolments.mentorId,
        cohortMentorId: cohorts.defaultMentorId,
      })
      .from(enrolments)
      .leftJoin(cohorts, eq(enrolments.cohortId, cohorts.id))
      .where(eq(enrolments.studentId, studentId));

    return rows.some(
      (row) =>
        row.mentorId === mentorUserId || row.cohortMentorId === mentorUserId,
    );
  }

  private async resolveAllowedStudentIds(
    principal: Pick<Principal, "id" | "role">,
    requestedStudentId?: string,
  ): Promise<string[] | null> {
    if (principal.role === "admin") {
      return requestedStudentId ? [requestedStudentId] : null;
    }

    if (principal.role === "student") {
      const [own] = await this.db
        .select({ id: students.id })
        .from(students)
        .where(eq(students.userId, principal.id))
        .limit(1);
      if (!own) {
        return [];
      }
      if (requestedStudentId && requestedStudentId !== own.id) {
        return [];
      }
      return [own.id];
    }

    const mentorRows = await this.db
      .select({
        studentId: enrolments.studentId,
        mentorId: enrolments.mentorId,
        cohortMentorId: cohorts.defaultMentorId,
      })
      .from(enrolments)
      .leftJoin(cohorts, eq(enrolments.cohortId, cohorts.id));

    const ids = Array.from(
      new Set(
        mentorRows
          .filter(
            (row) =>
              row.mentorId === principal.id ||
              row.cohortMentorId === principal.id,
          )
          .map((row) => row.studentId),
      ),
    );

    if (requestedStudentId) {
      return ids.includes(requestedStudentId) ? [requestedStudentId] : [];
    }
    return ids;
  }

  async listItems(
    principal: Pick<Principal, "id" | "role">,
    studentId?: string,
  ): Promise<ScholarVaultListResponse> {
    const allowedStudentIds = await this.resolveAllowedStudentIds(
      principal,
      studentId,
    );
    if (allowedStudentIds !== null && allowedStudentIds.length === 0) {
      return { items: [], total: 0 };
    }

    const conditions = [isNull(scholarVaultItems.removedAt)];
    if (allowedStudentIds !== null) {
      conditions.push(inArray(scholarVaultItems.studentId, allowedStudentIds));
    }

    const rows = await this.db
      .select({
        id: scholarVaultItems.id,
        studentId: scholarVaultItems.studentId,
        studentName: students.fullName,
        studentCode: students.studentCode,
        documentId: scholarVaultItems.documentId,
        documentFileName: documents.fileName,
        sessionId: scholarVaultItems.sessionId,
        title: scholarVaultItems.title,
        noteText: scholarVaultItems.noteText,
        addedBy: scholarVaultItems.addedBy,
        addedAt: scholarVaultItems.addedAt,
        removedAt: scholarVaultItems.removedAt,
      })
      .from(scholarVaultItems)
      .innerJoin(students, eq(scholarVaultItems.studentId, students.id))
      .leftJoin(documents, eq(scholarVaultItems.documentId, documents.id))
      .where(and(...conditions))
      .orderBy(desc(scholarVaultItems.addedAt));

    const items = await this.attachAddedByNames(rows);
    return { items, total: items.length };
  }

  async createItem(
    input: CreateScholarVaultItemRequest,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<ScholarVaultItemDto> {
    if (principal.role === "mentor") {
      const allowed = await this.hasMentorAccessToStudent(
        principal.id,
        input.studentId,
      );
      if (!allowed) {
        throw new ForbiddenException(
          "You do not have permission to add Scholar Vault items for this student.",
        );
      }
    } else if (principal.role !== "admin") {
      throw new ForbiddenException("Only admin or mentor can add vault items.");
    }

    const [student] = await this.db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.id, input.studentId))
      .limit(1);
    if (!student) {
      throw new NotFoundException(`Student ${input.studentId} not found.`);
    }

    if (input.documentId) {
      const [doc] = await this.db
        .select({ id: documents.id, studentId: documents.studentId })
        .from(documents)
        .where(
          and(eq(documents.id, input.documentId), isNull(documents.deletedAt)),
        )
        .limit(1);
      if (!doc || doc.studentId !== input.studentId) {
        throw new BadRequestException(
          "Document does not exist or does not belong to this student.",
        );
      }
    }

    if (input.sessionId) {
      const [session] = await this.db
        .select({
          id: mentoringSessions.id,
          studentId: mentoringSessions.studentId,
        })
        .from(mentoringSessions)
        .where(eq(mentoringSessions.id, input.sessionId))
        .limit(1);
      if (!session || session.studentId !== input.studentId) {
        throw new BadRequestException(
          "Session does not exist or does not belong to this student.",
        );
      }
    }

    const [inserted] = await this.db
      .insert(scholarVaultItems)
      .values({
        studentId: input.studentId,
        documentId: input.documentId ?? null,
        sessionId: input.sessionId ?? null,
        title: input.title,
        noteText: input.noteText ?? null,
        addedBy: principal.id,
      })
      .returning();

    if (!inserted) {
      throw new Error("Failed to insert Scholar Vault item.");
    }

    return this.getById(inserted.id);
  }

  async removeItem(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<{ id: string; removed: true }> {
    const [existing] = await this.db
      .select({
        id: scholarVaultItems.id,
        studentId: scholarVaultItems.studentId,
        removedAt: scholarVaultItems.removedAt,
      })
      .from(scholarVaultItems)
      .where(eq(scholarVaultItems.id, id))
      .limit(1);

    if (!existing || existing.removedAt !== null) {
      throw new NotFoundException(`Scholar Vault item ${id} not found.`);
    }

    if (principal.role === "mentor") {
      const allowed = await this.hasMentorAccessToStudent(
        principal.id,
        existing.studentId,
      );
      if (!allowed) {
        throw new ForbiddenException(
          "You do not have permission to remove Scholar Vault items for this student.",
        );
      }
    } else if (principal.role !== "admin") {
      throw new ForbiddenException(
        "Only admin or mentor can remove vault items.",
      );
    }

    await this.db
      .update(scholarVaultItems)
      .set({ removedAt: new Date(), removedBy: principal.id })
      .where(eq(scholarVaultItems.id, id));

    return { id, removed: true };
  }

  private async getById(id: string): Promise<ScholarVaultItemDto> {
    const [row] = await this.db
      .select({
        id: scholarVaultItems.id,
        studentId: scholarVaultItems.studentId,
        studentName: students.fullName,
        studentCode: students.studentCode,
        documentId: scholarVaultItems.documentId,
        documentFileName: documents.fileName,
        sessionId: scholarVaultItems.sessionId,
        title: scholarVaultItems.title,
        noteText: scholarVaultItems.noteText,
        addedBy: scholarVaultItems.addedBy,
        addedAt: scholarVaultItems.addedAt,
        removedAt: scholarVaultItems.removedAt,
      })
      .from(scholarVaultItems)
      .innerJoin(students, eq(scholarVaultItems.studentId, students.id))
      .leftJoin(documents, eq(scholarVaultItems.documentId, documents.id))
      .where(eq(scholarVaultItems.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Scholar Vault item ${id} not found.`);
    }
    const [dto] = await this.attachAddedByNames([row]);
    if (!dto) {
      throw new NotFoundException(`Scholar Vault item ${id} not found.`);
    }
    return dto;
  }

  private async attachAddedByNames(
    rows: Array<{
      id: string;
      studentId: string;
      studentName: string;
      studentCode: string;
      documentId: string | null;
      documentFileName: string | null;
      sessionId: string | null;
      title: string;
      noteText: string | null;
      addedBy: string | null;
      addedAt: Date;
      removedAt: Date | null;
    }>,
  ): Promise<ScholarVaultItemDto[]> {
    const userIds = Array.from(
      new Set(
        rows.map((r) => r.addedBy).filter((v): v is string => Boolean(v)),
      ),
    );
    const userMap = new Map<string, string>();
    if (userIds.length > 0) {
      const userRows = await this.db
        .select({ id: users.id, name: users.name })
        .from(users)
        .where(inArray(users.id, userIds));
      for (const u of userRows) {
        userMap.set(u.id, u.name);
      }
    }

    return rows.map((row) => ({
      id: row.id,
      studentId: row.studentId,
      studentName: row.studentName,
      studentCode: row.studentCode,
      documentId: row.documentId,
      documentFileName: row.documentFileName,
      sessionId: row.sessionId,
      title: row.title,
      noteText: row.noteText,
      addedBy: row.addedBy,
      addedByName: row.addedBy ? (userMap.get(row.addedBy) ?? null) : null,
      addedAt: row.addedAt.toISOString(),
      removedAt: row.removedAt ? row.removedAt.toISOString() : null,
    }));
  }
}
