import { describe, expect, it } from "vitest";
import { type AuditInsert, AuditRepository } from "./audit.repository.js";
import { AuditService } from "./audit.service.js";

class CapturingAuditRepository extends AuditRepository {
  readonly entries: AuditInsert[] = [];

  override async insert(entry: AuditInsert): Promise<void> {
    this.entries.push(entry);
  }
}

describe("AuditService", () => {
  it("allowlists metadata and removes secret-bearing fields", async () => {
    const repository = new CapturingAuditRepository();
    const service = new AuditService(repository);

    await service.record({
      action: "auth.login.success",
      targetType: "user",
      targetId: "user-123",
      metadata: {
        method: "password",
        password: "never-store",
        turnstileToken: "never-store",
        cookie: "never-store",
      },
    });

    expect(repository.entries).toHaveLength(1);
    expect(repository.entries[0]?.metadata).toEqual({ method: "password" });
  });
});
