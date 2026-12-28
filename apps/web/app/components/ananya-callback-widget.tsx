"use client";

import {
  CALLBACK_MAX_MESSAGE_LENGTH,
  CALLBACK_TIMEZONE,
  type CallbackRequestDto,
  CallbackRequestSchema,
} from "@incepto/contracts/callback";
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  addDaysToDateKey,
  CALLBACK_BOOKING_HORIZON_DAYS,
  formatDisplayDate,
  formatMonthYear,
  getFirstSelectableBusinessDay,
  getMonthCalendarGrid,
  getTodayIstDateKey,
  isSelectableBusinessDay,
  makeBookedSlotKey,
  mockCallbackAvailabilityProvider,
  parseDateKey,
} from "../../lib/callback-availability";
import { useCallbackWidget } from "./callback-widget-context";

type FieldErrors = Partial<
  Record<
    "fullName" | "email" | "date" | "timeSlot" | "message",
    string | undefined
  >
>;

const WEEKDAY_HEADERS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"] as const;

function HeadsetIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M4 12a8 8 0 0 1 16 0" />
      <rect x="3" y="12" width="4" height="6" rx="1.5" />
      <rect x="17" y="12" width="4" height="6" rx="1.5" />
      <path d="M19 18v1a3 3 0 0 1-3 3h-3" />
      <circle cx="11.5" cy="22" r="0.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

function PhoneIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.58 2.81.7A2 2 0 0 1 22 16.92z" />
    </svg>
  );
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </svg>
  );
}

function CloseIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

function ChevronDownIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function AnanyaCallbackWidget() {
  const { isOpen, closeWidget, toggleWidget } = useCallbackWidget();
  const launcherRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  const todayKey = useMemo(() => getTodayIstDateKey(), []);
  const maxDateKey = useMemo(
    () => addDaysToDateKey(todayKey, CALLBACK_BOOKING_HORIZON_DAYS),
    [todayKey],
  );
  const defaultMonthDate = useMemo(
    () =>
      parseDateKey(getFirstSelectableBusinessDay(todayKey)) ??
      new Date(Date.UTC(2026, 11, 29, 12, 0, 0)),
    [todayKey],
  );

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedSlot, setSelectedSlot] = useState("");
  const [message, setMessage] = useState("");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [viewYear, setViewYear] = useState(defaultMonthDate.getUTCFullYear());
  const [viewMonth, setViewMonth] = useState(defaultMonthDate.getUTCMonth());
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [submittedRequest, setSubmittedRequest] =
    useState<CallbackRequestDto | null>(null);
  const [bookedSlots, setBookedSlots] = useState<ReadonlySet<string>>(
    () => new Set(),
  );

  const minMonthDate = parseDateKey(todayKey) ?? defaultMonthDate;
  const maxMonthDate = parseDateKey(maxDateKey) ?? defaultMonthDate;
  const canGoPrevMonth =
    viewYear > minMonthDate.getUTCFullYear() ||
    (viewYear === minMonthDate.getUTCFullYear() &&
      viewMonth > minMonthDate.getUTCMonth());
  const canGoNextMonth =
    viewYear < maxMonthDate.getUTCFullYear() ||
    (viewYear === maxMonthDate.getUTCFullYear() &&
      viewMonth < maxMonthDate.getUTCMonth());

  const calendarWeeks = useMemo(
    () => getMonthCalendarGrid(viewYear, viewMonth),
    [viewYear, viewMonth],
  );

  const timeSlots = useMemo(() => {
    if (!selectedDate) {
      return [];
    }
    return mockCallbackAvailabilityProvider.getSlotsForDate(
      selectedDate,
      bookedSlots,
    );
  }, [selectedDate, bookedSlots]);

  useEffect(() => {
    if (!isOpen) {
      if (wasOpenRef.current) {
        launcherRef.current?.focus();
      }
      wasOpenRef.current = false;
      return;
    }

    wasOpenRef.current = true;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeWidget();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, closeWidget]);

  function clearFieldError(field: keyof FieldErrors) {
    setFieldErrors((prev) => {
      if (!prev[field]) {
        return prev;
      }
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }

  function handlePrevMonth() {
    if (!canGoPrevMonth) {
      return;
    }
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  }

  function handleNextMonth() {
    if (!canGoNextMonth) {
      return;
    }
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  }

  function handleSelectDate(dateKey: string) {
    setSelectedDate(dateKey);
    setSelectedSlot("");
    setCalendarOpen(false);
    clearFieldError("date");
    clearFieldError("timeSlot");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = CallbackRequestSchema.safeParse({
      fullName,
      email,
      date: selectedDate,
      timeSlot: selectedSlot,
      message,
    });

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      setFieldErrors({
        fullName: flattened.fullName?.[0],
        email: flattened.email?.[0],
        date: flattened.date?.[0],
        timeSlot: flattened.timeSlot?.[0],
        message: flattened.message?.[0],
      });
      return;
    }

    const chosenSlot = timeSlots.find((s) => s.label === parsed.data.timeSlot);
    if (!chosenSlot?.available) {
      setFieldErrors({
        timeSlot: "Please choose an available time slot.",
      });
      return;
    }

    setBookedSlots((prev) => {
      const next = new Set(prev);
      next.add(makeBookedSlotKey(parsed.data.date, parsed.data.timeSlot));
      return next;
    });
    setFieldErrors({});
    setCalendarOpen(false);
    setSubmittedRequest(parsed.data);
  }

  function handleBookAnother() {
    setSubmittedRequest(null);
    setFullName("");
    setEmail("");
    setSelectedDate("");
    setSelectedSlot("");
    setMessage("");
    setCalendarOpen(false);
    setFieldErrors({});
  }

  return (
    <div className="ananya-root">
      {isOpen ? (
        <section
          id="ananya-callback-dialog"
          className="ananya-window"
          role="dialog"
          aria-modal="false"
          aria-labelledby="ananya-widget-title"
        >
          <header className="ananya-header">
            <div className="ananya-header__identity">
              <div className="ananya-avatar" aria-hidden="true">
                <HeadsetIcon className="h-5 w-5" />
                <span className="ananya-online-dot" />
              </div>
              <div>
                <h2 id="ananya-widget-title" className="ananya-header__title">
                  Ananya
                </h2>
                <p className="ananya-header__subtitle">
                  Academic Callback Concierge · {CALLBACK_TIMEZONE}
                </p>
              </div>
            </div>
            <button
              type="button"
              className="ananya-header__close"
              onClick={closeWidget}
              aria-label="Close callback window"
            >
              <CloseIcon className="h-4 w-4" />
            </button>
          </header>

          <div className="ananya-body">
            {submittedRequest ? (
              <div className="ananya-confirmation">
                <div className="ananya-bubble ananya-bubble--confirm">
                  <p className="ananya-bubble__eyebrow">Call back scheduled</p>
                  <p className="ananya-bubble__text">
                    Thank you, <strong>{submittedRequest.fullName}</strong>. We
                    have received your request and our academic advisor will
                    reach out at your selected time.
                  </p>
                  <dl className="ananya-summary">
                    <div>
                      <dt>Full Name</dt>
                      <dd>{submittedRequest.fullName}</dd>
                    </div>
                    <div>
                      <dt>Email</dt>
                      <dd>{submittedRequest.email}</dd>
                    </div>
                    <div>
                      <dt>Preferred Slot</dt>
                      <dd>
                        {formatDisplayDate(submittedRequest.date)} ·{" "}
                        {submittedRequest.timeSlot} {CALLBACK_TIMEZONE}
                      </dd>
                    </div>
                    {submittedRequest.message ? (
                      <div>
                        <dt>Message</dt>
                        <dd>{submittedRequest.message}</dd>
                      </div>
                    ) : null}
                  </dl>
                </div>

                <div className="ananya-confirmation__actions">
                  <button
                    type="button"
                    className="ananya-btn-secondary"
                    onClick={handleBookAnother}
                  >
                    Book another slot
                  </button>
                  <button
                    type="button"
                    className="button button-gold ananya-btn-compact"
                    onClick={closeWidget}
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="ananya-bubble">
                  <p className="ananya-bubble__text">
                    Hi, I&apos;m Ananya. Share your details and pick an open
                    slot — our academic advisor will call you back.
                  </p>
                </div>

                <form
                  className="ananya-form"
                  onSubmit={handleSubmit}
                  noValidate
                >
                  <div className="ananya-field">
                    <label htmlFor="ananya-full-name" className="ananya-label">
                      Full Name <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="ananya-full-name"
                      type="text"
                      autoComplete="name"
                      placeholder="e.g., Priya Nair"
                      className="ananya-input"
                      value={fullName}
                      aria-invalid={Boolean(fieldErrors.fullName)}
                      aria-describedby={
                        fieldErrors.fullName
                          ? "ananya-full-name-error"
                          : undefined
                      }
                      onChange={(e) => {
                        setFullName(e.target.value);
                        clearFieldError("fullName");
                      }}
                    />
                    {fieldErrors.fullName ? (
                      <p id="ananya-full-name-error" className="ananya-error">
                        {fieldErrors.fullName}
                      </p>
                    ) : null}
                  </div>

                  <div className="ananya-field">
                    <label htmlFor="ananya-email" className="ananya-label">
                      Email Address <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="ananya-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@example.com"
                      className="ananya-input"
                      value={email}
                      aria-invalid={Boolean(fieldErrors.email)}
                      aria-describedby={
                        fieldErrors.email ? "ananya-email-error" : undefined
                      }
                      onChange={(e) => {
                        setEmail(e.target.value);
                        clearFieldError("email");
                      }}
                    />
                    {fieldErrors.email ? (
                      <p id="ananya-email-error" className="ananya-error">
                        {fieldErrors.email}
                      </p>
                    ) : null}
                  </div>

                  <div className="ananya-field">
                    <label
                      htmlFor="ananya-date-trigger"
                      className="ananya-label"
                    >
                      Preferred Date ({CALLBACK_TIMEZONE}){" "}
                      <span aria-hidden="true">*</span>
                    </label>
                    <button
                      id="ananya-date-trigger"
                      type="button"
                      className="ananya-date-trigger"
                      aria-expanded={calendarOpen}
                      aria-controls="ananya-calendar-dropdown"
                      aria-invalid={Boolean(fieldErrors.date)}
                      onClick={() => setCalendarOpen((prev) => !prev)}
                    >
                      <span className="ananya-date-trigger__label">
                        <CalendarIcon className="h-4 w-4 flex-none" />
                        <span>
                          {selectedDate
                            ? formatDisplayDate(selectedDate)
                            : "Select a date (Mon–Fri)"}
                        </span>
                      </span>
                      <ChevronDownIcon
                        className={`h-4 w-4 ananya-chevron ${
                          calendarOpen ? "ananya-chevron--open" : ""
                        }`}
                      />
                    </button>
                    {fieldErrors.date ? (
                      <p id="ananya-date-error" className="ananya-error">
                        {fieldErrors.date}
                      </p>
                    ) : null}

                    {calendarOpen ? (
                      <fieldset
                        id="ananya-calendar-dropdown"
                        className="ananya-calendar-panel"
                        aria-label="Choose a callback date"
                      >
                        <div className="ananya-calendar-nav">
                          <button
                            type="button"
                            className="ananya-calendar-nav__btn"
                            disabled={!canGoPrevMonth}
                            onClick={handlePrevMonth}
                            aria-label="Previous month"
                          >
                            ‹
                          </button>
                          <span className="ananya-calendar-nav__month">
                            {formatMonthYear(viewYear, viewMonth)}
                          </span>
                          <button
                            type="button"
                            className="ananya-calendar-nav__btn"
                            disabled={!canGoNextMonth}
                            onClick={handleNextMonth}
                            aria-label="Next month"
                          >
                            ›
                          </button>
                        </div>

                        <div
                          className="ananya-calendar-grid"
                          aria-hidden="true"
                        >
                          {WEEKDAY_HEADERS.map((day) => (
                            <span key={day} className="ananya-calendar-weekday">
                              {day}
                            </span>
                          ))}
                        </div>

                        <div className="ananya-calendar-grid">
                          {calendarWeeks.flat().map((cell) => {
                            const selectable =
                              cell.inCurrentMonth &&
                              isSelectableBusinessDay(cell.dateKey, todayKey);
                            const isSelected = cell.dateKey === selectedDate;
                            return (
                              <button
                                key={cell.dateKey}
                                type="button"
                                disabled={!selectable}
                                data-date-key={cell.dateKey}
                                aria-label={formatDisplayDate(cell.dateKey)}
                                aria-pressed={isSelected}
                                className={`ananya-calendar-day ${
                                  !cell.inCurrentMonth
                                    ? "ananya-calendar-day--outside"
                                    : isSelected
                                      ? "ananya-calendar-day--selected"
                                      : selectable
                                        ? "ananya-calendar-day--selectable"
                                        : "ananya-calendar-day--disabled"
                                }`}
                                onClick={() => handleSelectDate(cell.dateKey)}
                              >
                                {cell.dayOfMonth}
                              </button>
                            );
                          })}
                        </div>
                      </fieldset>
                    ) : null}
                  </div>

                  <div className="ananya-field">
                    <div className="ananya-slot-header">
                      <span className="ananya-label">
                        Time Slot ({CALLBACK_TIMEZONE}){" "}
                        <span aria-hidden="true">*</span>
                      </span>
                      {selectedDate ? (
                        <span className="ananya-slot-legend">
                          <span className="ananya-legend-item">
                            <span className="ananya-legend-swatch ananya-legend-swatch--open" />
                            Open
                          </span>
                          <span className="ananya-legend-item">
                            <span className="ananya-legend-swatch ananya-legend-swatch--cut" />
                            Unavailable
                          </span>
                        </span>
                      ) : null}
                    </div>

                    {selectedDate ? (
                      <div className="ananya-slot-grid">
                        {timeSlots.map((slot) => {
                          const isSelected = selectedSlot === slot.label;
                          if (!slot.available) {
                            return (
                              <button
                                key={slot.id}
                                type="button"
                                disabled
                                aria-disabled="true"
                                data-slot-status="unavailable"
                                className="ananya-slot-btn ananya-slot-btn--unavailable"
                              >
                                {slot.label}
                              </button>
                            );
                          }
                          return (
                            <button
                              key={slot.id}
                              type="button"
                              aria-pressed={isSelected}
                              data-slot-status="available"
                              className={`ananya-slot-btn ${
                                isSelected
                                  ? "ananya-slot-btn--selected"
                                  : "ananya-slot-btn--available"
                              }`}
                              onClick={() => {
                                setSelectedSlot(slot.label);
                                clearFieldError("timeSlot");
                              }}
                            >
                              {slot.label}
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="ananya-slot-hint">
                        Choose a weekday above to view open and unavailable time
                        slots.
                      </p>
                    )}

                    {fieldErrors.timeSlot ? (
                      <p id="ananya-slot-error" className="ananya-error">
                        {fieldErrors.timeSlot}
                      </p>
                    ) : null}
                  </div>

                  <div className="ananya-field">
                    <div className="ananya-label-row">
                      <label htmlFor="ananya-message" className="ananya-label">
                        Message (optional)
                      </label>
                      <span className="ananya-char-count">
                        {message.length}/{CALLBACK_MAX_MESSAGE_LENGTH}
                      </span>
                    </div>
                    <textarea
                      id="ananya-message"
                      rows={2}
                      maxLength={CALLBACK_MAX_MESSAGE_LENGTH}
                      placeholder="Share your research interest or question..."
                      className="ananya-input ananya-textarea"
                      value={message}
                      aria-invalid={Boolean(fieldErrors.message)}
                      onChange={(e) => {
                        setMessage(e.target.value);
                        clearFieldError("message");
                      }}
                    />
                    {fieldErrors.message ? (
                      <p id="ananya-message-error" className="ananya-error">
                        {fieldErrors.message}
                      </p>
                    ) : null}
                  </div>

                  <button
                    type="submit"
                    className="button button-gold ananya-submit"
                  >
                    <PhoneIcon className="h-4 w-4" />
                    <span>Confirm Call Back</span>
                  </button>
                </form>
              </>
            )}
          </div>
        </section>
      ) : null}

      <button
        ref={launcherRef}
        type="button"
        className={`ananya-fab ${isOpen ? "ananya-fab--open" : ""}`}
        aria-label={
          isOpen
            ? "Close Ananya callback window"
            : "Ananya — Would you like a call back?"
        }
        aria-expanded={isOpen}
        aria-controls="ananya-callback-dialog"
        onClick={toggleWidget}
      >
        {isOpen ? (
          <CloseIcon className="h-5 w-5 ananya-fab__close-icon" />
        ) : (
          <>
            <span className="ananya-fab__resting">
              <HeadsetIcon className="h-6 w-6" />
              <span className="ananya-online-dot ananya-online-dot--fab" />
            </span>
            <span className="ananya-fab__expanded">
              <PhoneIcon className="h-4 w-4 flex-none" />
              <span className="ananya-fab__text">
                Would you like a call back?
              </span>
            </span>
          </>
        )}
      </button>
    </div>
  );
}
