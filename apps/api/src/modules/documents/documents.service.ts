import { randomUUID } from "node:crypto";
import path from "node:path";
import type { Readable } from "node:stream";
import type {
  DocumentDto,
  DocumentsListResponse,
  Principal,
  UploadDocumentMetadata,
} from "@incepto/contracts";
import {
  BadRequestException,
  Inject,
  Injectable,
  type OnModuleInit,
  Optional,
  PayloadTooLargeException,
} from "@nestjs/common";
import { AchievementsService } from "../achievements/achievements.service.js";
import { AuditService } from "../auth/audit/audit.service.js";
import { NotificationsService } from "../notifications/notifications.service.js";
import { PgBossService } from "../pg-boss/pg-boss.service.js";
import { assertCanManageDocument } from "./documents.policy.js";
import {
  type DocumentDownloadMeta,
  DocumentsRepository,
} from "./documents.repository.js";
import { detectAllowedMagicBytes } from "./magic-bytes.js";
import { STORAGE_PORT, type StoragePort } from "./storage/storage.port.js";

export interface UploadedDocumentFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

const RECYCLE_BIN_RETENTION_MS = 30 * 24 * 60 * 60 * 1000;

function sanitizeFileName(rawName: string): string {
  const base = path.basename(rawName || "document");
  return base.replace(/[\r\n"\\/]/g, "_").slice(0, 180) || "document";
}

@Injectable()
export class DocumentsService implements OnModuleInit {
  constructor(
    @Inject(DocumentsRepository)
    private readonly repository: DocumentsRepository,
    @Inject(STORAGE_PORT)
    private readonly storage: StoragePort,
    @Inject(AuditService)
    private readonly audit: AuditService,
    @Inject(PgBossService)
    private readonly pgBoss: PgBossService,
    @Inject(AchievementsService)
    private readonly achievements: AchievementsService,
    @Optional()
    @Inject(NotificationsService)
    private readonly notifications?: NotificationsService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.pgBoss.registerCron(
      "documents_recycle_bin_purge",
      "0 2 * * *",
      async () => {
        await this.purgeExpiredRecycleBin();
      },
    );
  }

  async listActiveDocuments(
    principal: Pick<Principal, "id" | "role">,
    studentId?: string,
  ): Promise<DocumentsListResponse> {
    const docs = await this.repository.listActiveDocuments(
      principal,
      studentId,
    );
    return { documents: docs, total: docs.length };
  }

  async listRecycleBin(
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentsListResponse> {
    const docs = await this.repository.listRecycleBin(principal);
    return { documents: docs, total: docs.length };
  }

  async uploadDocument(
    file: UploadedDocumentFile | undefined,
    metadata: UploadDocumentMetadata,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentDto> {
    if (!file?.buffer || file.buffer.length === 0) {
      throw new BadRequestException("A non-empty file upload is required.");
    }

    const hasMentorAccess =
      principal.role === "mentor"
        ? await this.repository.hasMentorAccessToStudent(
            principal.id,
            metadata.studentId,
          )
        : false;
    assertCanManageDocument(principal, hasMentorAccess);

    await this.repository.assertStudentAndSessionExist(
      metadata.studentId,
      metadata.sessionId ?? null,
    );

    const detected = detectAllowedMagicBytes(file.buffer);
    if (!detected) {
      throw new BadRequestException(
        "Unsupported or invalid file signature. Allowed types: PDF, DOCX, PPTX, XLSX, JPG, PNG.",
      );
    }

    if (file.buffer.length > detected.maxBytes) {
      const limitMb = Math.round(detected.maxBytes / (1024 * 1024));
      throw new PayloadTooLargeException(
        `File exceeds maximum allowed size of ${limitMb}MB for ${detected.fileType.toUpperCase()}.`,
      );
    }

    const safeFileName = sanitizeFileName(file.originalname);
    const storageKey = `documents/${metadata.studentId}/${randomUUID()}.${detected.fileType}`;

    await this.storage.putObject(storageKey, file.buffer);

    try {
      const created = await this.repository.createDocument({
        studentId: metadata.studentId,
        sessionId: metadata.sessionId ?? null,
        storageKey,
        fileName: safeFileName,
        fileType: detected.fileType,
        mimeType: detected.mimeType,
        fileSizeBytes: file.buffer.length,
        uploadedBy: principal.id,
        uploadedByAdmin: principal.role === "admin",
        visibleToStudent: metadata.visibleToStudent,
      });

      await this.audit.record({
        actorId: principal.id,
        actorRole: principal.role,
        action: "document.uploaded",
        targetType: "document",
        targetId: created.id,
        metadata: {
          studentId: metadata.studentId,
          fileType: detected.fileType,
          fileSizeBytes: file.buffer.length,
          visibleToStudent: metadata.visibleToStudent,
        },
      });

      await this.achievements.awardByTrigger(
        metadata.studentId,
        "document_uploaded",
        `document:${created.id}`,
      );

      if (metadata.visibleToStudent && this.notifications) {
        await this.notifications.emitNotification({
          studentId: metadata.studentId,
          adminOnly: false,
          type: "document_shared",
          title: "New document shared with you",
          body: `${safeFileName} has been shared in your document library.`,
          actionUrl: "/scholars",
        });
      }

      return created;
    } catch (error) {
      await this.storage.deleteObject(storageKey);
      throw error;
    }
  }

  async openDownloadStream(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<{ meta: DocumentDownloadMeta; stream: Readable }> {
    const meta = await this.repository.getDocumentForDownload(id, principal);
    const stream = await this.storage.openReadStream(meta.storageKey);
    return { meta, stream };
  }

  async updateVisibility(
    id: string,
    visibleToStudent: boolean,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentDto> {
    const updated = await this.repository.updateVisibility(
      id,
      visibleToStudent,
      principal,
    );
    await this.audit.record({
      actorId: principal.id,
      actorRole: principal.role,
      action: "document.visibility_updated",
      targetType: "document",
      targetId: id,
      metadata: { visibleToStudent },
    });
    if (visibleToStudent && this.notifications) {
      await this.notifications.emitNotification({
        studentId: updated.studentId,
        adminOnly: false,
        type: "document_shared",
        title: "New document shared with you",
        body: `${updated.fileName} is now visible in your document library.`,
        actionUrl: "/scholars",
      });
    }
    return updated;
  }

  async softDelete(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentDto> {
    const deleted = await this.repository.softDelete(id, principal);
    await this.audit.record({
      actorId: principal.id,
      actorRole: principal.role,
      action: "document.soft_deleted",
      targetType: "document",
      targetId: id,
      metadata: { studentId: deleted.studentId },
    });
    return deleted;
  }

  async restore(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<DocumentDto> {
    const restored = await this.repository.restore(id, principal);
    await this.audit.record({
      actorId: principal.id,
      actorRole: principal.role,
      action: "document.restored",
      targetType: "document",
      targetId: id,
      metadata: { studentId: restored.studentId },
    });
    return restored;
  }

  async hardDelete(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<{ id: string; hardDeleted: true }> {
    const removed = await this.repository.hardDeleteById(id, principal);
    await this.storage.deleteObject(removed.storageKey);
    await this.audit.record({
      actorId: principal.id,
      actorRole: principal.role,
      action: "document.hard_deleted",
      targetType: "document",
      targetId: id,
      metadata: { storageKey: removed.storageKey },
    });
    return { id: removed.id, hardDeleted: true };
  }

  async purgeExpiredRecycleBin(now = new Date()): Promise<number> {
    const cutoff = new Date(now.getTime() - RECYCLE_BIN_RETENTION_MS);
    const expired = await this.repository.findExpiredRecycleBinDocs(cutoff);
    for (const item of expired) {
      await this.storage.deleteObject(item.storageKey);
      await this.repository.deleteDocumentRowById(item.id);
    }
    return expired.length;
  }
}
