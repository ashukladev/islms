import { describe, expect, it } from "vitest";
import {
  CreateScholarVaultItemRequestSchema,
  PhaseResumeRevisitRequestSchema,
  UploadDocumentMetadataSchema,
} from "./documents.js";

describe("Phase 2D documents & vault contracts", () => {
  const validUuid = "11111111-1111-4111-8111-111111111111";

  it("requires at least 10 characters for Resume/Revisit reason", () => {
    const short = PhaseResumeRevisitRequestSchema.safeParse({
      action: "revisit",
      targetPhaseId: validUuid,
      reason: "too short",
    });
    expect(short.success).toBe(false);

    const valid = PhaseResumeRevisitRequestSchema.safeParse({
      action: "revisit",
      targetPhaseId: validUuid,
      reason: "Student needed more clarity on methodology before advancing.",
    });
    expect(valid.success).toBe(true);
  });

  it("requires either documentId or noteText on Scholar Vault item", () => {
    const empty = CreateScholarVaultItemRequestSchema.safeParse({
      studentId: validUuid,
      title: "Career Goals",
    });
    expect(empty.success).toBe(false);

    const withNote = CreateScholarVaultItemRequestSchema.safeParse({
      studentId: validUuid,
      title: "Career Goals",
      noteText: "Promoted from S-03",
    });
    expect(withNote.success).toBe(true);
  });

  it("defaults visibleToStudent to true on document upload metadata", () => {
    const parsed = UploadDocumentMetadataSchema.parse({
      studentId: validUuid,
    });
    expect(parsed.visibleToStudent).toBe(true);
  });
});
