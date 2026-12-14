import type {
  CreateScholarVaultItemRequest,
  Principal,
  ScholarVaultItemDto,
  ScholarVaultListResponse,
} from "@incepto/contracts";
import { Inject, Injectable } from "@nestjs/common";
import { AuditService } from "../auth/audit/audit.service.js";
import { ScholarVaultRepository } from "./scholar-vault.repository.js";

@Injectable()
export class ScholarVaultService {
  constructor(
    @Inject(ScholarVaultRepository)
    private readonly repository: ScholarVaultRepository,
    @Inject(AuditService)
    private readonly audit: AuditService,
  ) {}

  listItems(
    principal: Pick<Principal, "id" | "role">,
    studentId?: string,
  ): Promise<ScholarVaultListResponse> {
    return this.repository.listItems(principal, studentId);
  }

  async createItem(
    input: CreateScholarVaultItemRequest,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<ScholarVaultItemDto> {
    const created = await this.repository.createItem(input, principal);
    await this.audit.record({
      actorId: principal.id,
      actorRole: principal.role,
      action: "scholar_vault.item_added",
      targetType: "scholar_vault_item",
      targetId: created.id,
      metadata: {
        studentId: created.studentId,
        documentId: created.documentId,
      },
    });
    return created;
  }

  async removeItem(
    id: string,
    principal: Pick<Principal, "id" | "role">,
  ): Promise<{ id: string; removed: true }> {
    const removed = await this.repository.removeItem(id, principal);
    await this.audit.record({
      actorId: principal.id,
      actorRole: principal.role,
      action: "scholar_vault.item_removed",
      targetType: "scholar_vault_item",
      targetId: id,
    });
    return removed;
  }
}
