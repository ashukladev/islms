import { describe, expect, it } from "vitest";
import {
  AttachMeetUrlRequestSchema,
  CalendarMonthQuerySchema,
  CancelSessionRequestSchema,
  CreateSessionRequestSchema,
  StudentSessionNoteDtoSchema,
} from "./sessions.js";

describe("sessions contracts", () => {
  it("validates strict Google Meet URLs", () => {
    expect(
      AttachMeetUrlRequestSchema.safeParse({
        meetUrl: "https://meet.google.com/abc-defg-hij",
      }).success,
    ).toBe(true);

    expect(
      AttachMeetUrlRequestSchema.safeParse({
        meetUrl: "https://zoom.us/j/12345",
      }).success,
    ).toBe(false);

    expect(
      AttachMeetUrlRequestSchema.safeParse({
        meetUrl: "https://meet.google.com/ABC-DEFG-HIJ",
      }).success,
    ).toBe(false);
  });

  it("requires a non-trivial cancellation reason and valid session creation fields", () => {
    expect(CancelSessionRequestSchema.safeParse({ reason: "no" }).success).toBe(
      false,
    );
    expect(
      CancelSessionRequestSchema.safeParse({
        reason: "Student requested reschedule",
      }).success,
    ).toBe(true);

    const parsed = CreateSessionRequestSchema.parse({
      enrolmentId: "11111111-1111-4111-8111-111111111111",
      phaseId: "22222222-2222-4222-8222-222222222222",
      sessionType: "Goal Setting",
      scheduledAt: "2026-10-26T05:30:00Z",
    });
    expect(parsed.durationMins).toBe(60);
  });

  it("strips internalNotes from StudentSessionNoteDtoSchema", () => {
    const parsed = StudentSessionNoteDtoSchema.parse({
      id: "11111111-1111-4111-8111-111111111111",
      sessionId: "22222222-2222-4222-8222-222222222222",
      studentFeedback: "Great progress on lit review.",
      internalNotes: "SECRET_SHOULD_BE_STRIPPED",
      updatedAt: "2026-10-26T06:00:00Z",
    });
    expect("internalNotes" in parsed).toBe(false);
  });

  it("coerces calendar month query parameters", () => {
    const query = CalendarMonthQuerySchema.parse({
      year: "2026",
      month: "10",
    });
    expect(query).toEqual({ year: 2026, month: 10 });
  });
});
