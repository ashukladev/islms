import { describe, expect, it } from "vitest";
import {
  CreateApplicationRequestSchema,
  canTransitionApplicationStatus,
  TransitionApplicationRequestSchema,
} from "./admissions.js";

describe("admissions contracts", () => {
  it("enforces strict linear stage transitions and rejection from any active stage", () => {
    expect(canTransitionApplicationStatus("received", "under_review")).toBe(
      true,
    );
    expect(canTransitionApplicationStatus("received", "shortlisted")).toBe(
      false,
    );
    expect(canTransitionApplicationStatus("offer_sent", "enrolled")).toBe(true);
    expect(canTransitionApplicationStatus("shortlisted", "rejected")).toBe(
      true,
    );
    expect(canTransitionApplicationStatus("enrolled", "rejected")).toBe(false);
    expect(canTransitionApplicationStatus("rejected", "under_review")).toBe(
      false,
    );
  });

  it("requires interviewAt when transitioning to interview_scheduled and validates Meet URL", () => {
    const missingDate = TransitionApplicationRequestSchema.safeParse({
      toStatus: "interview_scheduled",
    });
    expect(missingDate.success).toBe(false);

    const badMeet = TransitionApplicationRequestSchema.safeParse({
      toStatus: "interview_scheduled",
      interviewAt: "2027-01-15T10:00:00.000Z",
      interviewMeetUrl: "https://zoom.us/j/123",
    });
    expect(badMeet.success).toBe(false);

    const valid = TransitionApplicationRequestSchema.safeParse({
      toStatus: "interview_scheduled",
      interviewAt: "2027-01-15T10:00:00.000Z",
      interviewMeetUrl: "https://meet.google.com/abc-defg-hij",
    });
    expect(valid.success).toBe(true);
  });

  it("validates create application payload", () => {
    const parsed = CreateApplicationRequestSchema.safeParse({
      fullName: "Asha Mehta",
      email: "asha@example.com",
      programmeId: "11111111-1111-4111-8111-111111111111",
    });
    expect(parsed.success).toBe(true);
  });
});
