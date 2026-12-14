import { describe, expect, it } from "vitest";
import {
  BulkAssignMentorRequestSchema,
  CreateCohortRequestSchema,
  UpdateCohortRequestSchema,
} from "./cohorts.js";

describe("cohorts contracts", () => {
  it("validates cohort creation requests with optional programme and capacity", () => {
    const parsed = CreateCohortRequestSchema.parse({
      season: "autumn",
      year: 2027,
      programmeId: null,
      capacity: 15,
    });
    expect(parsed.season).toBe("autumn");
    expect(parsed.year).toBe(2027);
  });

  it("rejects out-of-range years and invalid seasons", () => {
    expect(() =>
      CreateCohortRequestSchema.parse({ season: "monsoon", year: 2027 }),
    ).toThrow();
    expect(() =>
      CreateCohortRequestSchema.parse({ season: "winter", year: 1999 }),
    ).toThrow();
  });

  it("validates cohort updates and bulk mentor assignment", () => {
    expect(UpdateCohortRequestSchema.parse({ status: "active" }).status).toBe(
      "active",
    );
    expect(
      BulkAssignMentorRequestSchema.parse({ mentorId: "mentor-1" }).mentorId,
    ).toBe("mentor-1");
  });
});
