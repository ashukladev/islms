import { describe, expect, it } from "vitest";
import {
  computeSessionJoinState,
  formatSessionLabel,
  resolveCalendarColourKey,
} from "./sessions.policy.js";

describe("sessions.policy", () => {
  const now = new Date("2026-10-26T10:00:00.000Z");

  it("computes join window states accurately", () => {
    expect(
      computeSessionJoinState(
        {
          status: "scheduled",
          scheduledAt: new Date("2026-10-26T10:10:00.000Z"),
          meetUrl: "https://meet.google.com/abc-defg-hij",
        },
        now,
      ),
    ).toBe("active");

    expect(
      computeSessionJoinState(
        {
          status: "scheduled",
          scheduledAt: new Date("2026-10-26T09:15:00.000Z"),
          meetUrl: "https://meet.google.com/abc-defg-hij",
        },
        now,
      ),
    ).toBe("expired");

    expect(
      computeSessionJoinState(
        {
          status: "scheduled",
          scheduledAt: new Date("2026-10-27T10:00:00.000Z"),
          meetUrl: null,
        },
        now,
      ),
    ).toBe("missing_48h");

    expect(
      computeSessionJoinState(
        {
          status: "scheduled",
          scheduledAt: new Date("2026-10-30T10:00:00.000Z"),
          meetUrl: null,
        },
        now,
      ),
    ).toBe("no_url");
  });

  it("resolves CAL_COLOUR_MAP for today, PhD phases, and DBA blocks", () => {
    expect(
      resolveCalendarColourKey(
        {
          status: "scheduled",
          scheduledAt: new Date("2026-10-26T14:00:00.000Z"),
          programmeSlug: "phd-rise",
          programmeType: "phd",
          blockCode: "P0",
          phaseNo: 0,
        },
        now,
      ),
    ).toBe("navy");

    expect(
      resolveCalendarColourKey(
        {
          status: "scheduled",
          scheduledAt: new Date("2026-10-28T14:00:00.000Z"),
          programmeSlug: "phd-crest",
          programmeType: "phd",
          blockCode: "P0",
          phaseNo: 0,
        },
        now,
      ),
    ).toBe("blue");

    expect(
      resolveCalendarColourKey(
        {
          status: "scheduled",
          scheduledAt: new Date("2026-10-28T14:00:00.000Z"),
          programmeSlug: "dba-comprehensive",
          programmeType: "dba",
          blockCode: "C2",
          phaseNo: 10,
        },
        now,
      ),
    ).toBe("purple");
  });

  it("formats session labels with zero-padding", () => {
    expect(formatSessionLabel(1)).toBe("S-01");
    expect(formatSessionLabel(12)).toBe("S-12");
  });
});
