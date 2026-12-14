import type { AuditTrailResponse } from "@incepto/contracts";
import { auditLogs, type Database, users } from "@incepto/db";
import { Controller, Get, Inject, Module, Query } from "@nestjs/common";
import { SkipThrottle } from "@nestjs/throttler";
import { desc, eq, ilike, or } from "drizzle-orm";
import { AuthModule } from "../auth/auth.module.js";
import { AUTH_DATABASE } from "../auth/database.token.js";
import { Roles } from "../auth/decorators/roles.decorator.js";
import { SKIP_ALL_AUTH_THROTTLE } from "../auth/rate-limit.js";

@SkipThrottle(SKIP_ALL_AUTH_THROTTLE)
@Controller("audit-logs")
export class AuditController {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  @Get()
  @Roles("admin")
  async listAuditLogs(
    @Query("search") search?: string,
    @Query("limit") limitRaw?: string,
  ): Promise<AuditTrailResponse> {
    const parsedLimit = Math.min(
      200,
      Math.max(1, Number.parseInt(limitRaw ?? "100", 10) || 100),
    );
    const trimmed = search?.trim();
    const whereClause = trimmed
      ? or(
          ilike(auditLogs.action, `%${trimmed}%`),
          ilike(auditLogs.targetType, `%${trimmed}%`),
        )
      : undefined;

    const rows = await this.db
      .select({
        id: auditLogs.id,
        actorId: auditLogs.actorId,
        actorName: users.name,
        actorRole: auditLogs.actorRole,
        action: auditLogs.action,
        targetType: auditLogs.targetType,
        targetId: auditLogs.targetId,
        metadata: auditLogs.metadata,
        createdAt: auditLogs.createdAt,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.actorId, users.id))
      .where(whereClause)
      .orderBy(desc(auditLogs.createdAt))
      .limit(parsedLimit);

    return {
      items: rows.map((row) => ({
        id: row.id,
        actorId: row.actorId,
        actorName: row.actorName ?? null,
        actorRole: row.actorRole,
        action: row.action,
        targetType: row.targetType,
        targetId: row.targetId,
        metadata:
          row.metadata && typeof row.metadata === "object"
            ? (row.metadata as Record<string, unknown>)
            : null,
        createdAt: row.createdAt.toISOString(),
      })),
      total: rows.length,
    };
  }
}

@Module({
  imports: [AuthModule],
  controllers: [AuditController],
})
export class AuditModule {}
