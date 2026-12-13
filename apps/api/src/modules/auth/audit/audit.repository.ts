import { auditLogs, type Database, type UserRole } from "@incepto/db";
import { Inject, Injectable } from "@nestjs/common";
import { AUTH_DATABASE } from "../database.token.js";

export interface AuditInsert {
  actorId?: string | undefined;
  actorRole?: UserRole | undefined;
  action: string;
  targetType?: string | undefined;
  targetId?: string | undefined;
  metadata?: Record<string, string | number | boolean | null> | undefined;
  ipAddress?: string | undefined;
  userAgent?: string | undefined;
}

@Injectable()
export class AuditRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db?: Database) {}

  async insert(entry: AuditInsert): Promise<void> {
    if (!this.db) {
      throw new Error("Audit database unavailable");
    }
    await this.db.insert(auditLogs).values({
      id: crypto.randomUUID(),
      actorId: entry.actorId,
      actorRole: entry.actorRole,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      metadata: entry.metadata ?? {},
      ipAddress: entry.ipAddress,
      userAgent: entry.userAgent,
    });
  }
}
