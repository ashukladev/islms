import type { UserRole } from "@incepto/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { AuditRepository } from "./audit.repository.js";

type AuditMetadata = Record<string, string | number | boolean | null>;

@Injectable()
export class AuditService {
  constructor(
    @Inject(AuditRepository) private readonly repository: AuditRepository,
  ) {}

  async record(input: {
    actorId?: string | undefined;
    actorRole?: UserRole | undefined;
    action: string;
    targetType?: string | undefined;
    targetId?: string | undefined;
    metadata?: AuditMetadata | undefined;
    ipAddress?: string | undefined;
    userAgent?: string | undefined;
  }): Promise<void> {
    await this.repository.insert({
      actorId: input.actorId,
      actorRole: input.actorRole,
      action: input.action,
      targetType: input.targetType,
      targetId: input.targetId,
      metadata: this.sanitize(input.metadata),
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    });
  }

  private sanitize(
    metadata: AuditMetadata | undefined,
  ): AuditMetadata | undefined {
    if (!metadata) {
      return undefined;
    }

    const sanitized: AuditMetadata = {};
    for (const [key, value] of Object.entries(metadata)) {
      const normalizedKey = key.toLowerCase();
      if (
        normalizedKey.includes("password") ||
        normalizedKey.includes("cookie") ||
        normalizedKey.includes("token") ||
        normalizedKey.includes("secret") ||
        normalizedKey.includes("authorization") ||
        normalizedKey.includes("email")
      ) {
        continue;
      }
      sanitized[key] = value;
    }
    return sanitized;
  }
}
