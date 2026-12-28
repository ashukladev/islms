import { describe, expect, it } from "vitest";
import {
  CALLBACK_MAX_MESSAGE_LENGTH,
  CallbackRequestSchema,
  CallbackSlotSchema,
} from "./callback.js";

describe("CallbackRequestSchema", () => {
  it("accepts a valid request with optional message and normalizes fields", () => {
    const parsed = CallbackRequestSchema.safeParse({
      fullName: "  Ananya Sharma  ",
      email: "  ANANYA.SHARMA@Example.com  ",
      date: "2026-12-29",
      timeSlot: "10:30 AM",
      message: "  Interested in DBA Focus  ",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({
        fullName: "Ananya Sharma",
        email: "ananya.sharma@example.com",
        date: "2026-12-29",
        timeSlot: "10:30 AM",
        message: "Interested in DBA Focus",
      });
    }
  });

  it("defaults omitted message to an empty string", () => {
    const parsed = CallbackRequestSchema.safeParse({
      fullName: "Rohan Verma",
      email: "rohan@example.com",
      date: "2026-12-30",
      timeSlot: "2:00 PM",
    });

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.message).toBe("");
    }
  });

  it("rejects empty or single-character full name", () => {
    for (const fullName of ["", "   ", "A"]) {
      const parsed = CallbackRequestSchema.safeParse({
        fullName,
        email: "rohan@example.com",
        date: "2026-12-30",
        timeSlot: "2:00 PM",
      });
      expect(parsed.success).toBe(false);
      if (!parsed.success) {
        expect(parsed.error.flatten().fieldErrors.fullName).toContain(
          "Please enter your full name.",
        );
      }
    }
  });

  it("rejects invalid email addresses", () => {
    const parsed = CallbackRequestSchema.safeParse({
      fullName: "Rohan Verma",
      email: "not-an-email",
      date: "2026-12-30",
      timeSlot: "2:00 PM",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.email).toContain(
        "Please enter a valid email address.",
      );
    }
  });

  it("rejects invalid or empty date and empty timeSlot", () => {
    const parsed = CallbackRequestSchema.safeParse({
      fullName: "Rohan Verma",
      email: "rohan@example.com",
      date: "",
      timeSlot: "   ",
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const errors = parsed.error.flatten().fieldErrors;
      expect(errors.date).toContain("Please select a preferred date.");
      expect(errors.timeSlot).toContain(
        "Please choose an available time slot.",
      );
    }
  });

  it("rejects messages longer than 500 characters", () => {
    const parsed = CallbackRequestSchema.safeParse({
      fullName: "Rohan Verma",
      email: "rohan@example.com",
      date: "2026-12-30",
      timeSlot: "2:00 PM",
      message: "a".repeat(CALLBACK_MAX_MESSAGE_LENGTH + 1),
    });
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(parsed.error.flatten().fieldErrors.message).toContain(
        `Message must be ${CALLBACK_MAX_MESSAGE_LENGTH} characters or fewer.`,
      );
    }
  });
});

describe("CallbackSlotSchema", () => {
  it("validates a well-formed slot", () => {
    const parsed = CallbackSlotSchema.safeParse({
      id: "10-30",
      label: "10:30 AM",
      time24: "10:30",
      available: true,
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects invalid 24-hour time format", () => {
    const parsed = CallbackSlotSchema.safeParse({
      id: "bad",
      label: "10:30 AM",
      time24: "10:3",
      available: false,
    });
    expect(parsed.success).toBe(false);
  });
});
