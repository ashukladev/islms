import type {
  CalendarColourKey,
  SessionJoinState,
  SessionStatus,
} from "@incepto/contracts";

export function computeSessionJoinState(
  input: {
    status: SessionStatus;
    scheduledAt: Date;
    meetUrl: string | null;
  },
  now: Date = new Date(),
): SessionJoinState {
  if (
    input.status === "completed" ||
    input.status === "cancelled" ||
    input.status === "no_show"
  ) {
    return "closed";
  }

  const diffMs = input.scheduledAt.getTime() - now.getTime();
  const fortyEightHoursMs = 48 * 60 * 60 * 1000;
  const fifteenMinsMs = 15 * 60 * 1000;
  const thirtyMinsMs = 30 * 60 * 1000;

  if (!input.meetUrl) {
    return diffMs <= fortyEightHoursMs ? "missing_48h" : "no_url";
  }

  if (diffMs <= fifteenMinsMs && diffMs >= -thirtyMinsMs) {
    return "active";
  }

  if (diffMs < -thirtyMinsMs) {
    return "expired";
  }

  return "too_early";
}

export function isSessionUpcoming(
  input: { status: SessionStatus; scheduledAt: Date },
  now: Date = new Date(),
): boolean {
  const thirtyMinsMs = 30 * 60 * 1000;
  return (
    input.status === "scheduled" &&
    input.scheduledAt.getTime() >= now.getTime() - thirtyMinsMs
  );
}

export function resolveCalendarColourKey(
  input: {
    status: SessionStatus;
    scheduledAt: Date;
    programmeSlug: string;
    programmeType: "phd" | "dba";
    blockCode: string;
    phaseNo: number;
  },
  now: Date = new Date(),
): CalendarColourKey {
  const todayUtc = now.toISOString().slice(0, 10);
  const sessionUtc = input.scheduledAt.toISOString().slice(0, 10);
  if (sessionUtc === todayUtc && input.status === "scheduled") {
    return "navy";
  }

  if (input.programmeType === "phd") {
    if (
      (input.programmeSlug === "phd-rise" ||
        input.programmeSlug === "phd-crest") &&
      input.blockCode === "P0"
    ) {
      return "blue";
    }
    if (input.programmeSlug === "phd-climb" && input.blockCode === "P1") {
      return "yellow";
    }
    if (input.blockCode === "P2") {
      return "green";
    }
    if (input.programmeSlug === "phd-soar" && input.phaseNo >= 4) {
      return "purple";
    }
    return "slate";
  }

  // DBA blocks: D, B1..B3 (diagnostic/foundation) -> blue; B4..B6, AUDIT -> yellow; C1..C5 -> purple
  if (["D", "B1", "B2", "B3"].includes(input.blockCode)) {
    return "blue";
  }
  if (["B4", "B5", "B6", "AUDIT"].includes(input.blockCode)) {
    return "yellow";
  }
  if (["C1", "C2", "C3", "C4", "C5"].includes(input.blockCode)) {
    return "purple";
  }
  return "slate";
}

export function formatSessionLabel(sessionNo: number): string {
  return `S-${String(sessionNo).padStart(2, "0")}`;
}
