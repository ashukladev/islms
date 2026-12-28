import type { CallbackSlotDto } from "@incepto/contracts/callback";

export const CALLBACK_BOOKING_HORIZON_DAYS = 45;
export const CALLBACK_IST_TIMEZONE = "Asia/Kolkata";

export interface CallbackSlotDefinition {
  id: string;
  label: string;
  time24: string;
}

export const DEFAULT_CALLBACK_SLOTS: readonly CallbackSlotDefinition[] = [
  { id: "10-00", label: "10:00 AM", time24: "10:00" },
  { id: "10-30", label: "10:30 AM", time24: "10:30" },
  { id: "11-00", label: "11:00 AM", time24: "11:00" },
  { id: "11-30", label: "11:30 AM", time24: "11:30" },
  { id: "12-00", label: "12:00 PM", time24: "12:00" },
  { id: "14-00", label: "2:00 PM", time24: "14:00" },
  { id: "14-30", label: "2:30 PM", time24: "14:30" },
  { id: "15-30", label: "3:30 PM", time24: "15:30" },
  { id: "16-30", label: "4:30 PM", time24: "16:30" },
  { id: "17-00", label: "5:00 PM", time24: "17:00" },
];

export interface CallbackAvailabilityProvider {
  getSlotsForDate(
    dateKey: string,
    bookedSlotKeys?: ReadonlySet<string>,
  ): CallbackSlotDto[];
}

export interface CalendarGridCell {
  dateKey: string;
  dayOfMonth: number;
  inCurrentMonth: boolean;
}

const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

export function makeBookedSlotKey(dateKey: string, slotLabel: string): string {
  return `${dateKey}|${slotLabel}`;
}

export function parseDateKey(dateKey: string): Date | null {
  const match = DATE_KEY_PATTERN.exec(dateKey);
  if (!match) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (
    !Number.isInteger(year) ||
    !Number.isInteger(month) ||
    !Number.isInteger(day) ||
    month < 1 ||
    month > 12 ||
    day < 1 ||
    day > 31
  ) {
    return null;
  }
  // Use UTC noon so date arithmetic never shifts across DST or timezone edges.
  const date = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function formatDateKey(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(
    date.getUTCDate(),
  )}`;
}

export function addDaysToDateKey(dateKey: string, days: number): string {
  const date = parseDateKey(dateKey);
  if (!date) {
    return dateKey;
  }
  date.setUTCDate(date.getUTCDate() + days);
  return formatDateKey(date);
}

export function getTodayIstDateKey(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: CALLBACK_IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

export function isWeekendDateKey(dateKey: string): boolean {
  const date = parseDateKey(dateKey);
  if (!date) {
    return true;
  }
  const dayOfWeek = date.getUTCDay();
  return dayOfWeek === 0 || dayOfWeek === 6;
}

export function isSelectableBusinessDay(
  dateKey: string,
  todayKey: string = getTodayIstDateKey(),
  horizonDays: number = CALLBACK_BOOKING_HORIZON_DAYS,
): boolean {
  if (!parseDateKey(dateKey) || !parseDateKey(todayKey)) {
    return false;
  }
  if (isWeekendDateKey(dateKey)) {
    return false;
  }
  const maxDateKey = addDaysToDateKey(todayKey, horizonDays);
  return dateKey >= todayKey && dateKey <= maxDateKey;
}

export function getFirstSelectableBusinessDay(
  todayKey: string = getTodayIstDateKey(),
): string {
  let cursor = todayKey;
  for (let i = 0; i < 7; i += 1) {
    if (!isWeekendDateKey(cursor)) {
      return cursor;
    }
    cursor = addDaysToDateKey(cursor, 1);
  }
  return todayKey;
}

export function getMonthCalendarGrid(
  year: number,
  monthIndex: number,
): CalendarGridCell[][] {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1, 12, 0, 0));
  const mondayFirstOffset = (firstOfMonth.getUTCDay() + 6) % 7;
  const daysInMonth = new Date(
    Date.UTC(year, monthIndex + 1, 0, 12, 0, 0),
  ).getUTCDate();
  const totalCells = Math.ceil((mondayFirstOffset + daysInMonth) / 7) * 7;

  const weeks: CalendarGridCell[][] = [];
  let currentWeek: CalendarGridCell[] = [];

  for (let cellIndex = 0; cellIndex < totalCells; cellIndex += 1) {
    const dayOffset = cellIndex - mondayFirstOffset;
    const cellDate = new Date(
      Date.UTC(year, monthIndex, 1 + dayOffset, 12, 0, 0),
    );
    const inCurrentMonth =
      cellDate.getUTCFullYear() === year &&
      cellDate.getUTCMonth() === monthIndex;

    currentWeek.push({
      dateKey: formatDateKey(cellDate),
      dayOfMonth: cellDate.getUTCDate(),
      inCurrentMonth,
    });

    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }

  return weeks;
}

export function formatDisplayDate(dateKey: string): string {
  const date = parseDateKey(dateKey);
  if (!date) {
    return dateKey;
  }
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export function formatMonthYear(year: number, monthIndex: number): string {
  const date = new Date(Date.UTC(year, monthIndex, 1, 12, 0, 0));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(date);
}

function hashDateKey(dateKey: string): number {
  let hash = 2166136261;
  for (let i = 0; i < dateKey.length; i += 1) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function getUnavailableIndices(
  dateKey: string,
  slotCount: number,
): Set<number> {
  const unavailable = new Set<number>();
  if (slotCount === 0) {
    return unavailable;
  }
  const targetCount = Math.min(3, Math.max(1, slotCount - 1));
  let seed = hashDateKey(dateKey);
  while (unavailable.size < targetCount) {
    unavailable.add(seed % slotCount);
    seed = Math.imul(seed ^ 0x9e3779b9, 1664525) + 1013904223;
    seed >>>= 0;
  }
  return unavailable;
}

export const mockCallbackAvailabilityProvider: CallbackAvailabilityProvider = {
  getSlotsForDate(
    dateKey: string,
    bookedSlotKeys: ReadonlySet<string> = new Set(),
  ): CallbackSlotDto[] {
    const unavailableIndices = getUnavailableIndices(
      dateKey,
      DEFAULT_CALLBACK_SLOTS.length,
    );

    return DEFAULT_CALLBACK_SLOTS.map((slot, index) => {
      const bookedInSession = bookedSlotKeys.has(
        makeBookedSlotKey(dateKey, slot.label),
      );
      return {
        id: slot.id,
        label: slot.label,
        time24: slot.time24,
        available: !unavailableIndices.has(index) && !bookedInSession,
      };
    });
  },
};
