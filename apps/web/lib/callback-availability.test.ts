import { describe, expect, it } from "vitest";
import {
  addDaysToDateKey,
  CALLBACK_BOOKING_HORIZON_DAYS,
  DEFAULT_CALLBACK_SLOTS,
  getFirstSelectableBusinessDay,
  getMonthCalendarGrid,
  getTodayIstDateKey,
  isSelectableBusinessDay,
  makeBookedSlotKey,
  mockCallbackAvailabilityProvider,
} from "./callback-availability";

describe("callback-availability", () => {
  it("converts UTC timestamps into IST calendar date keys", () => {
    // 2026-12-28 20:00 UTC is 2026-12-29 01:30 IST.
    const utcEvening = new Date("2026-12-28T20:00:00.000Z");
    expect(getTodayIstDateKey(utcEvening)).toBe("2026-12-29");
  });

  it("blocks past dates, weekends, and dates past the 45-day horizon", () => {
    const today = "2026-12-28"; // Monday
    expect(isSelectableBusinessDay("2026-12-27", today)).toBe(false); // past Sunday
    expect(isSelectableBusinessDay("2026-12-25", today)).toBe(false); // past Friday
    expect(isSelectableBusinessDay("2027-01-02", today)).toBe(false); // Saturday
    expect(isSelectableBusinessDay("2027-01-03", today)).toBe(false); // Sunday

    const beyondHorizon = addDaysToDateKey(
      today,
      CALLBACK_BOOKING_HORIZON_DAYS + 1,
    );
    expect(isSelectableBusinessDay(beyondHorizon, today)).toBe(false);

    expect(isSelectableBusinessDay("2026-12-28", today)).toBe(true); // Monday
    expect(isSelectableBusinessDay("2026-12-29", today)).toBe(true); // Tuesday
    expect(isSelectableBusinessDay("2027-01-01", today)).toBe(true); // Friday
  });

  it("advances weekend dates to the next Monday", () => {
    expect(getFirstSelectableBusinessDay("2026-12-26")).toBe("2026-12-28"); // Sat -> Mon
    expect(getFirstSelectableBusinessDay("2026-12-27")).toBe("2026-12-28"); // Sun -> Mon
    expect(getFirstSelectableBusinessDay("2026-12-29")).toBe("2026-12-29"); // Tue -> Tue
  });

  it("builds a valid Monday-first month calendar grid", () => {
    // December 2026 starts on Tuesday (index 1 in Mon-first grid) and has 31 days.
    const grid = getMonthCalendarGrid(2026, 11);
    expect(grid.length).toBeGreaterThanOrEqual(5);
    for (const week of grid) {
      expect(week).toHaveLength(7);
    }

    const firstWeek = grid[0];
    expect(firstWeek?.[0]?.inCurrentMonth).toBe(false);
    expect(firstWeek?.[1]?.dateKey).toBe("2026-12-01");
    expect(firstWeek?.[1]?.inCurrentMonth).toBe(true);

    const inMonthCells = grid.flat().filter((cell) => cell.inCurrentMonth);
    expect(inMonthCells).toHaveLength(31);
    expect(inMonthCells[30]?.dateKey).toBe("2026-12-31");
  });

  it("returns a deterministic mix of open and unavailable slots", () => {
    const first =
      mockCallbackAvailabilityProvider.getSlotsForDate("2026-12-29");
    const second =
      mockCallbackAvailabilityProvider.getSlotsForDate("2026-12-29");

    expect(first).toEqual(second);
    expect(first).toHaveLength(DEFAULT_CALLBACK_SLOTS.length);

    const available = first.filter((slot) => slot.available);
    const unavailable = first.filter((slot) => !slot.available);
    expect(available.length).toBe(7);
    expect(unavailable.length).toBe(3);
  });

  it("marks slots booked during the current session as unavailable", () => {
    const dateKey = "2026-12-29";
    const initial = mockCallbackAvailabilityProvider.getSlotsForDate(dateKey);
    const openSlot = initial.find((slot) => slot.available);
    expect(openSlot).toBeDefined();

    const booked = new Set([makeBookedSlotKey(dateKey, openSlot?.label ?? "")]);
    const updated = mockCallbackAvailabilityProvider.getSlotsForDate(
      dateKey,
      booked,
    );
    const matching = updated.find((slot) => slot.id === openSlot?.id);
    expect(matching?.available).toBe(false);
  });
});
