import { describe, expect, it } from "vitest";
import {
  ReviewAssessmentRequestSchema,
  SendManualNotificationRequestSchema,
} from "./operations.js";

describe("Phase 2E operations contracts", () => {
  const validUuid = "11111111-1111-4111-8111-111111111111";

  it("requires cohortId when manual notification target is cohort", () => {
    const missing = SendManualNotificationRequestSchema.safeParse({
      target: "cohort",
      title: "Cohort update",
      body: "Session schedule published.",
    });
    expect(missing.success).toBe(false);

    const valid = SendManualNotificationRequestSchema.safeParse({
      target: "cohort",
      cohortId: validUuid,
      title: "Cohort update",
      body: "Session schedule published.",
    });
    expect(valid.success).toBe(true);
  });

  it("validates assessment review score bounds", () => {
    const invalid = ReviewAssessmentRequestSchema.safeParse({
      status: "approved",
      score: 105,
      reviewerNotes: "Exceeds 100",
    });
    expect(invalid.success).toBe(false);

    const valid = ReviewAssessmentRequestSchema.safeParse({
      status: "approved",
      score: 88,
      reviewerNotes: "Strong research design and methodology alignment.",
    });
    expect(valid.success).toBe(true);
  });
});
