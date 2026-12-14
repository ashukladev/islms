import { describe, expect, it } from "vitest";
import {
  EnrolStudentRequestSchema,
  UpsertDimsRequestSchema,
} from "./students.js";

describe("students contracts", () => {
  it("validates 4-step enrolment request defaults", () => {
    const parsed = EnrolStudentRequestSchema.safeParse({
      fullName: "Rohan Verma",
      email: "rohan@example.com",
      programmeId: "11111111-1111-4111-8111-111111111111",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.source).toBe("direct");
      expect(parsed.data.paymentPlan).toBe("full");
    }
  });

  it("rejects out-of-range DIMS scores", () => {
    const bad = UpsertDimsRequestSchema.safeParse({
      designScore: 6,
      inquiryScore: 3,
      methodologyScore: 4,
      scholarlyWritingScore: 4,
      synthesisScore: 5,
    });
    expect(bad.success).toBe(false);

    const ok = UpsertDimsRequestSchema.safeParse({
      designScore: 4,
      inquiryScore: 3,
      methodologyScore: 4,
      scholarlyWritingScore: 4,
      synthesisScore: 5,
    });
    expect(ok.success).toBe(true);
  });
});
