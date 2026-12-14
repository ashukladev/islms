import type {
  DocumentDto,
  DocumentFileType,
  Principal,
} from "@incepto/contracts";
import {
  cohorts,
  type Database,
  documents,
  enrolments,
  mentoringSessions,
  students,
  users,
} from "@incepto/db";
import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { and, desc, eq, inArray, isNotNull, isNull, lt } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";
import {
  assertAdminOnlyRecycleBin,
  assertCanManageDocument,
} from "./documents.policy.js";

const RECYCLE_BIN_RETENTION_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface CreateDocumentRecordInput {
  studentId: string;
  sessionId: string | null;
  storageKey: string;
  fileName: string;
  fileType: DocumentFileType;
  mimeType: string;
  fileSizeBytes: number;
  uploadedBy: string;
  uploadedByAdmin: boolean;
  visibleToStudent: boolean;
}

export interface DocumentDownloadMeta {
  id: string;
  studentId: string;
  storageKey: string;
  fileName: string;
  mimeType: string;
  fileSizeBytes: number;
  visibleToStudent: boolean;
  deletedAt: Date | null;
}

@Injectable()
export class DocumentsRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async hasMentorAccessToStudent(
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

  async resolveAllowedStudentIds(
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

  async listActiveDocuments(
    principal: Pick<Principal, "id" | "role">,
    studentId?: string,
  ): Promise<DocumentDto[]> {
    const allowedStudentIds = await this.resolveAllowedStudentIds(
      principal,
      studentId,
    );
    if (allowedStudentIds !== null && allowedStudentIds.length === 0) {
      return [];
    }

    const conditions = [isNull(documents.deletedAt)];
    if (allowedStudentIds !== null) {
      conditions.push(inArray(documents.studentId, allowedStudentIds));
    }
    if (principal.role === "student") {
      conditions.push(eq(documents.visibleToStudent, true));
    }

    const rows = await this.db
      .select({
        id: documents.id,
        studentId: documents.studentId,
        studentName: students.fullName,
        studentCode: students.studentCode,
        sessionId: documents.sessionId,
        fileName: documents.fileName,
        fileType: documents.fileType,
        mimeType: documents.mimeType,
        fileSizeBytes: documents.fileSizeBytes,
        uploadedBy: documents.uploadedBy,
        uploadedByAdmin: documents.uploadedByAdmin,
        visibleToStudent: documents.visibleToStudent,
        withdrawnByStudent: documents.withdrawnByStudent,
        deletedAt: documents.deletedAt,
        deletedBy: documents.deletedBy,
        createdAt: documents.createdAt,
        updatedAt: documents.updatedAt,
      })
      .from(documents)
      .innerJoin(students, eq(documents.studentId, students.id))
      .where(and(...conditions))
      .orderBy(desc(documents.createdAt));

    return this.attachUserNames(rows);
  }

  async listRecycleBin(
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentDto[]> {
    assertAdminOnlyRecycleBin(principal);

    const rows = await this.db
      .select({
        id: documents.id,
        studentId: documents.studentId,
        studentName: students.fullName,
        studentCode: students.studentCode,
        sessionId: documents.sessionId,
        fileName: documents.fileName,
        fileType: documents.fileType,
        mimeType: documents.mimeType,
        fileSizeBytes: documents.fileSizeBytes,
        uploadedBy: documents.uploadedBy,
        uploadedByAdmin: documents.uploadedByAdmin,
        visibleToStudent: documents.visibleToStudent,
        withdrawnByStudent: documents.withdrawnByStudent,
        deletedAt: documents.deletedAt,
        deletedBy: documents.deletedBy,
        createdAt: documents.createdAt,
        updatedAt: documents.updatedAt,
      })
      .from(documents)
      .innerJoin(students, eq(documents.studentId, students.id))
      .where(isNotNull(documents.deletedAt))
      .orderBy(desc(documents.deletedAt));

    return this.attachUserNames(rows);
  }

  async assertStudentAndSessionExist(
    studentId: string,
    sessionId: string | null,
  ): Promise<void> {
    const [student] = await this.db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);
    if (!student) {
      throw new NotFoundException(`Student ${studentId} not found.`);
    }

    if (sessionId) {
      const [session] = await this.db
        .select({
          id: mentoringSessions.id,
          studentId: mentoringSessions.studentId,
        })
        .from(mentoringSessions)
        .where(eq(mentoringSessions.id, sessionId))
        .limit(1);
      if (!session || session.studentId !== studentId) {
        throw new BadRequestException(
          "Session does not exist or does not belong to this student.",
        );
      }
    }
  }

  async createDocument(input: CreateDocumentRecordInput): Promise<DocumentDto> {
    const [inserted] = await this.db
      .insert(documents)
      .values({
        studentId: input.studentId,
        sessionId: input.sessionId,
        storageKey: input.storageKey,
        fileName: input.fileName,
        fileType: input.fileType,
        mimeType: input.mimeType,
        fileSizeBytes: input.fileSizeBytes,
        uploadedBy: input.uploadedBy,
        uploadedByAdmin: input.uploadedByAdmin,
        visibleToStudent: input.visibleToStudent,
      })
      .returning();

    if (!inserted) {
      throw new Error("Failed to insert document record.");
    }

    return this.getDocumentDtoById(inserted.id);
  }

  async getDocumentForDownload(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentDownloadMeta> {
    const [doc] = await this.db
      .select({
        id: documents.id,
        studentId: documents.studentId,
        storageKey: documents.storageKey,
        fileName: documents.fileName,
        mimeType: documents.mimeType,
        fileSizeBytes: documents.fileSizeBytes,
        visibleToStudent: documents.visibleToStudent,
        deletedAt: documents.deletedAt,
      })
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);

    if (!doc) {
      throw new NotFoundException(`Document ${id} not found.`);
    }

    if (principal.role === "admin") {
      return doc;
    }

    if (principal.role === "student") {
      const [own] = await this.db
        .select({ id: students.id })
        .from(students)
        .where(eq(students.userId, principal.id))
        .limit(1);
      if (
        !own ||
        own.id !== doc.studentId ||
        doc.deletedAt !== null ||
        !doc.visibleToStudent
      ) {
        // Return 404 so hidden or other students' documents are never leaked
        throw new NotFoundException(`Document ${id} not found.`);
      }
      return doc;
    }

    const hasMentorAccess = await this.hasMentorAccessToStudent(
      principal.id,
      doc.studentId,
    );
    assertCanManageDocument(principal, hasMentorAccess);
    if (doc.deletedAt !== null) {
      throw new NotFoundException(`Document ${id} not found.`);
    }
    return doc;
  }

  async updateVisibility(
    id: string,
    visibleToStudent: boolean,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentDto> {
    const [existing] = await this.db
      .select({
        id: documents.id,
        studentId: documents.studentId,
        deletedAt: documents.deletedAt,
      })
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);
    if (!existing || existing.deletedAt !== null) {
      throw new NotFoundException(`Document ${id} not found.`);
    }

    const hasMentorAccess =
      principal.role === "mentor"
        ? await this.hasMentorAccessToStudent(principal.id, existing.studentId)
        : false;
    assertCanManageDocument(principal, hasMentorAccess);

    await this.db
      .update(documents)
      .set({ visibleToStudent, updatedAt: new Date() })
      .where(eq(documents.id, id));

    return this.getDocumentDtoById(id);
  }

  async softDelete(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentDto> {
    const [existing] = await this.db
      .select({
        id: documents.id,
        studentId: documents.studentId,
        deletedAt: documents.deletedAt,
      })
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);
    if (!existing || existing.deletedAt !== null) {
      throw new NotFoundException(`Document ${id} not found.`);
    }

    const hasMentorAccess =
      principal.role === "mentor"
        ? await this.hasMentorAccessToStudent(principal.id, existing.studentId)
        : false;
    assertCanManageDocument(principal, hasMentorAccess);

    const now = new Date();
    await this.db
      .update(documents)
      .set({ deletedAt: now, deletedBy: principal.id, updatedAt: now })
      .where(eq(documents.id, id));

    return this.getDocumentDtoById(id);
  }

  async restore(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentDto> {
    assertAdminOnlyRecycleBin(principal);

    const [existing] = await this.db
      .select({ id: documents.id, deletedAt: documents.deletedAt })
      .from(documents)
      .where(eq(documents.id, id))
      .limit(1);
    if (!existing || existing.deletedAt === null) {
      throw new NotFoundException(`Deleted document ${id} not found.`);
    }

    await this.db
      .update(documents)
      .set({ deletedAt: null, deletedBy: null, updatedAt: new Date() })
      .where(eq(documents.id, id));

    return this.getDocumentDtoById(id);
  }

  async hardDeleteById(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<{ id: string; storageKey: string }> {
    assertAdminOnlyRecycleBin(principal);

    const [deleted] = await this.db
      .delete(documents)
      .where(eq(documents.id, id))
      .returning({ id: documents.id, storageKey: documents.storageKey });

    if (!deleted) {
      throw new NotFoundException(`Document ${id} not found.`);
    }
    return deleted;
  }

  async findExpiredRecycleBinDocs(
    cutoffDate: Date,
  ): Promise<Array<{ id: string; storageKey: string }>> {
    return this.db
      .select({ id: documents.id, storageKey: documents.storageKey })
      .from(documents)
      .where(
        and(
          isNotNull(documents.deletedAt),
          lt(documents.deletedAt, cutoffDate),
        ),
      );
  }

  async deleteDocumentRowById(id: string): Promise<void> {
    await this.db.delete(documents).where(eq(documents.id, id));
  }

  private async getDocumentDtoById(id: string): Promise<DocumentDto> {
    const [row] = await this.db
      .select({
        id: documents.id,
        studentId: documents.studentId,
        studentName: students.fullName,
        studentCode: students.studentCode,
        sessionId: documents.sessionId,
        fileName: documents.fileName,
        fileType: documents.fileType,
        mimeType: documents.mimeType,
        fileSizeBytes: documents.fileSizeBytes,
        uploadedBy: documents.uploadedBy,
        uploadedByAdmin: documents.uploadedByAdmin,
        visibleToStudent: documents.visibleToStudent,
        withdrawnByStudent: documents.withdrawnByStudent,
        deletedAt: documents.deletedAt,
        deletedBy: documents.deletedBy,
        createdAt: documents.createdAt,
        updatedAt: documents.updatedAt,
      })
      .from(documents)
      .innerJoin(students, eq(documents.studentId, students.id))
      .where(eq(documents.id, id))
      .limit(1);

    if (!row) {
      throw new NotFoundException(`Document ${id} not found.`);
    }
    const [dto] = await this.attachUserNames([row]);
    if (!dto) {
      throw new NotFoundException(`Document ${id} not found.`);
    }
    return dto;
  }

  private async attachUserNames(
    rows: Array<{
      id: string;
      studentId: string;
      studentName: string;
      studentCode: string;
      sessionId: string | null;
      fileName: string;
      fileType: DocumentFileType;
      mimeType: string;
      fileSizeBytes: number;
      uploadedBy: string | null;
      uploadedByAdmin: boolean;
      visibleToStudent: boolean;
      withdrawnByStudent: boolean;
      deletedAt: Date | null;
      deletedBy: string | null;
      createdAt: Date;
      updatedAt: Date;
    }>,
  ): Promise<DocumentDto[]> {
    const userIds = Array.from(
      new Set(
        rows
          .flatMap((r) => [r.uploadedBy, r.deletedBy])
          .filter((v): v is string => Boolean(v)),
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

    const nowMs = Date.now();
    return rows.map((row) => {
      let expiresAt: string | null = null;
      let daysRemaining: number | null = null;
      if (row.deletedAt) {
        const expMs =
          row.deletedAt.getTime() + RECYCLE_BIN_RETENTION_DAYS * MS_PER_DAY;
        expiresAt = new Date(expMs).toISOString();
        daysRemaining = Math.max(0, Math.ceil((expMs - nowMs) / MS_PER_DAY));
      }
      return {
        id: row.id,
        studentId: row.studentId,
        studentName: row.studentName,
        studentCode: row.studentCode,
        sessionId: row.sessionId,
        fileName: row.fileName,
        fileType: row.fileType,
        mimeType: row.mimeType,
        fileSizeBytes: row.fileSizeBytes,
        uploadedBy: row.uploadedBy,
        uploadedByName: row.uploadedBy
          ? (userMap.get(row.uploadedBy) ?? null)
          : null,
        uploadedByAdmin: row.uploadedByAdmin,
        visibleToStudent: row.visibleToStudent,
        withdrawnByStudent: row.withdrawnByStudent,
        deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
        deletedBy: row.deletedBy,
        deletedByName: row.deletedBy
          ? (userMap.get(row.deletedBy) ?? null)
          : null,
        expiresAt,
        daysRemaining,
        createdAt: row.createdAt.toISOString(),
        updatedAt: row.updatedAt.toISOString(),
      };
    });
  }
}
