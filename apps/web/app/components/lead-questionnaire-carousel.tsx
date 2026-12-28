"use client";

import {
  LEAD_ACADEMIC_PERFORMANCE_OPTIONS,
  LEAD_CONSENT_TEXT,
  LEAD_CONSISTENT_EFFORT_OPTIONS,
  LEAD_DISCOVERY_CALL_OPTIONS,
  LEAD_DOCTORAL_PULL_OPTIONS,
  LEAD_FIELD_OF_INTEREST_OPTIONS,
  LEAD_FUNDING_OPTIONS,
  LEAD_MENTORING_FIT_OPTIONS,
  LEAD_PHD_JOURNEY_OPTIONS,
  LEAD_PLAN_PROBLEM_OPTIONS,
  LEAD_PRIOR_ACTIONS_OPTIONS,
  LEAD_PROFESSIONAL_SITUATION_OPTIONS,
  LEAD_QUESTIONS,
  LEAD_REFERRAL_SOURCE_OPTIONS,
  LEAD_RESEARCH_ENERGIZER_OPTIONS,
  LEAD_START_TIMELINE_OPTIONS,
  normalizeIndianPhone,
} from "@incepto/contracts";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { TurnstileWidget } from "./turnstile-widget";

interface GoogleAccountsIdApi {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: {
      theme?: "outline" | "filled_blue" | "filled_black";
      size?: "large" | "medium" | "small";
      text?: "signin_with" | "signup_with" | "continue_with";
      shape?: "rectangular" | "pill";
      width?: number;
    },
  ) => void;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: GoogleAccountsIdApi;
      };
    };
  }
}

export interface LeadQuestionnaireCarouselProps {
  turnstileEnabled?: boolean;
  turnstileSiteKey?: string | undefined;
  googleClientId?: string | undefined;
}

const PROGRESS_CHUNKS = [
  { id: 0, label: "1. Verify Email" },
  { id: 1, label: "2. Quick Profile" },
  { id: 2, label: "3. Research Style" },
  { id: 3, label: "4. Next Steps" },
] as const;

const NONE_YET_OPTION = "None yet, just starting to explore";
const GOOGLE_GSI_SCRIPT_ID = "google-gsi-client";
const GOOGLE_GSI_SRC = "https://accounts.google.com/gsi/client";

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (typeof payload === "object" && payload !== null) {
    const rec = payload as Record<string, unknown>;
    if (typeof rec.message === "string" && rec.message.trim().length > 0) {
      return rec.message;
    }
    if (Array.isArray(rec.message) && typeof rec.message[0] === "string") {
      return rec.message[0];
    }
  }
  return fallback;
}

interface NavyMultiSelectProps {
  id: string;
  label: string;
  options: readonly string[];
  selected: string[];
  onChange: (next: string[]) => void;
}

function NavyMultiSelect({
  id,
  label,
  options,
  selected,
  onChange,
}: NavyMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const toggleOption = (option: string) => {
    if (selected.includes(option)) {
      onChange(selected.filter((item) => item !== option));
      return;
    }
    if (option === NONE_YET_OPTION) {
      onChange([NONE_YET_OPTION]);
      return;
    }
    onChange([...selected.filter((item) => item !== NONE_YET_OPTION), option]);
  };

  const displayText =
    selected.length === 0
      ? "Select all that apply"
      : selected.length === 1
        ? (selected[0] ?? "1 selected")
        : `${selected.length} selected`;

  return (
    <div
      className="lead-carousel-field lead-carousel-field--wide"
      ref={wrapRef}
    >
      <label className="lead-carousel-label" htmlFor={id}>
        {label}
      </label>
      <div className="lead-multiselect-wrap">
        <button
          id={id}
          type="button"
          className="lead-carousel-select lead-multiselect-trigger"
          aria-expanded={open}
          aria-haspopup="listbox"
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="lead-multiselect-text">{displayText}</span>
          <span className="lead-carousel-chevron" aria-hidden="true">
            ▾
          </span>
        </button>
        {open ? (
          <fieldset className="lead-multiselect-popover" aria-label={label}>
            {options.map((option) => {
              const checked = selected.includes(option);
              return (
                <label key={option} className="lead-multiselect-option">
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleOption(option)}
                  />
                  <span>{option}</span>
                </label>
              );
            })}
            <button
              type="button"
              className="lead-multiselect-done"
              onClick={() => setOpen(false)}
            >
              Done
            </button>
          </fieldset>
        ) : null}
      </div>
    </div>
  );
}

export function LeadQuestionnaireCarousel({
  turnstileEnabled = false,
  turnstileSiteKey,
  googleClientId,
}: LeadQuestionnaireCarouselProps) {
  const baseId = useId();
  const googleButtonRef = useRef<HTMLDivElement | null>(null);
  const turnstileTokenRef = useRef("");

  // Navigation state: 0..3 slides, plus optional confirmation view
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [confirmed, setConfirmed] = useState(false);

  // Verification state
  const [email, setEmail] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState("");
  const [otpDeliveryHint, setOtpDeliveryHint] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);
  const [verificationToken, setVerificationToken] = useState<string | null>(
    null,
  );
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [honeypot, setHoneypot] = useState("");

  // Saved Part 1 session state (reused for Part 2 PATCH)
  const [inquiryId, setInquiryId] = useState<string | null>(null);
  const [leadToken, setLeadToken] = useState<string | null>(null);
  const [part2Completed, setPart2Completed] = useState(false);

  // Part 1 answers
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [phdJourney, setPhdJourney] = useState("");
  const [researchEnergizer, setResearchEnergizer] = useState("");
  const [doctoralPull, setDoctoralPull] = useState("");
  const [fieldOfInterest, setFieldOfInterest] = useState("");
  const [fieldOfInterestOther, setFieldOfInterestOther] = useState("");
  const [consentAccepted, setConsentAccepted] = useState(false);

  // Part 2 answers
  const [priorActions, setPriorActions] = useState<string[]>([]);
  const [planProblemReaction, setPlanProblemReaction] = useState("");
  const [consistentEffortDriver, setConsistentEffortDriver] = useState("");
  const [academicPerformance, setAcademicPerformance] = useState("");
  const [professionalSituation, setProfessionalSituation] = useState("");
  const [fundingPlan, setFundingPlan] = useState("");
  const [startTimeline, setStartTimeline] = useState("");
  const [mentoringFit, setMentoringFit] = useState("");
  const [discoveryCallInterest, setDiscoveryCallInterest] = useState("");
  const [referralSource, setReferralSource] = useState("");

  // UI feedback
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  turnstileTokenRef.current = turnstileToken;

  useEffect(() => {
    if (resendCooldown <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const handleGoogleCredential = useCallback(
    async (credential: string) => {
      setError(null);
      setBusy(true);
      try {
        const res = await fetch("/api/app/leads/verify-google", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            idToken: credential,
            turnstileToken: turnstileTokenRef.current,
            websiteHoneypot: honeypot,
          }),
        });
        const data: unknown = await res.json().catch(() => null);
        if (!res.ok) {
          setError(
            extractErrorMessage(
              data,
              "Google verification failed. Please verify with an email code instead.",
            ),
          );
          setTurnstileResetKey((prev) => prev + 1);
          setTurnstileToken("");
          return;
        }
        const parsed = data as {
          email: string;
          verificationToken: string;
          prefill?: { fullName?: string | null; phone?: string | null };
        };
        setVerifiedEmail(parsed.email);
        setEmail(parsed.email);
        setVerificationToken(parsed.verificationToken);
        if (parsed.prefill?.fullName) {
          setFullName(parsed.prefill.fullName);
        }
        if (parsed.prefill?.phone) {
          setPhone(parsed.prefill.phone);
        }
        setStep(1);
      } catch {
        setError("Network error while verifying Google account.");
      } finally {
        setBusy(false);
      }
    },
    [honeypot],
  );

  useEffect(() => {
    if (!googleClientId || step !== 0 || confirmed) {
      return;
    }

    let cancelled = false;
    const mountButton = () => {
      const api = window.google?.accounts?.id;
      if (cancelled || !api || !googleButtonRef.current) {
        return;
      }
      googleButtonRef.current.innerHTML = "";
      api.initialize({
        client_id: googleClientId,
        callback: (response) => {
          if (response.credential) {
            void handleGoogleCredential(response.credential);
          }
        },
      });
      api.renderButton(googleButtonRef.current, {
        theme: "outline",
        size: "large",
        text: "continue_with",
        shape: "rectangular",
        width: 260,
      });
    };

    if (window.google?.accounts?.id) {
      mountButton();
      return;
    }

    let script = document.getElementById(
      GOOGLE_GSI_SCRIPT_ID,
    ) as HTMLScriptElement | null;
    if (!script) {
      script = document.createElement("script");
      script.id = GOOGLE_GSI_SCRIPT_ID;
      script.src = GOOGLE_GSI_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
    script.addEventListener("load", mountButton);
    return () => {
      cancelled = true;
      script?.removeEventListener("load", mountButton);
    };
  }, [googleClientId, step, confirmed, handleGoogleCredential]);

  const handleRequestOtp = async () => {
    setError(null);
    const trimmedEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }
    if (turnstileEnabled && !turnstileToken) {
      setError("Please complete the spam verification check first.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/app/leads/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          turnstileToken,
          websiteHoneypot: honeypot,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          extractErrorMessage(
            data,
            "Unable to send verification code. Please try again.",
          ),
        );
        setTurnstileResetKey((prev) => prev + 1);
        setTurnstileToken("");
        return;
      }
      const parsed = data as { deliveryMode?: "resend" | "dev_console" };
      setOtpSent(true);
      setResendCooldown(30);
      setOtpDeliveryHint(
        parsed.deliveryMode === "dev_console"
          ? "Dev mode: check the API server log for your 6-digit code."
          : `We sent a 6-digit verification code to ${trimmedEmail}.`,
      );
    } catch {
      setError("Network error while sending code. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyOtp = async () => {
    setError(null);
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedCode = otpCode.trim();
    if (!/^\d{6}$/.test(trimmedCode)) {
      setError("Please enter the 6-digit verification code.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch("/api/app/leads/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          code: trimmedCode,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          extractErrorMessage(
            data,
            "Invalid or expired verification code. Please try again.",
          ),
        );
        return;
      }
      const parsed = data as {
        email: string;
        verificationToken: string;
        prefill?: { fullName?: string | null; phone?: string | null };
      };
      setVerifiedEmail(parsed.email);
      setVerificationToken(parsed.verificationToken);
      if (parsed.prefill?.fullName && !fullName) {
        setFullName(parsed.prefill.fullName);
      }
      if (parsed.prefill?.phone && !phone) {
        setPhone(parsed.prefill.phone);
      }
      setOtpCode("");
      setStep(1);
    } catch {
      setError("Network error while verifying code. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const validatePart1 = (): string | null => {
    if (!verificationToken) {
      return "Please verify your email address first.";
    }
    if (fullName.trim().length < 2) {
      return "Please enter your full name.";
    }
    const normalized = normalizeIndianPhone(phone);
    if (!/^\d{10}$/.test(normalized)) {
      return "Please enter a valid 10-digit phone or WhatsApp number.";
    }
    if (fieldOfInterest === "Other" && fieldOfInterestOther.trim().length < 2) {
      return "Please specify your field of interest.";
    }
    if (!consentAccepted) {
      return "Please tick the consent box so we can contact you about your enquiry.";
    }
    return null;
  };

  const handleSubmitPart1 = async (continueToPart2: boolean) => {
    setError(null);
    const validationError = validatePart1();
    if (validationError) {
      setError(validationError);
      return;
    }

    // If Part 1 was already saved in this session, reuse it when continuing.
    if (inquiryId && leadToken) {
      if (continueToPart2) {
        setStep(2);
      } else {
        setConfirmed(true);
      }
      return;
    }

    setBusy(true);
    try {
      const normalizedPhone = normalizeIndianPhone(phone);
      const res = await fetch("/api/app/leads/part1", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          verificationToken,
          fullName: fullName.trim(),
          phone: normalizedPhone,
          phdJourney: phdJourney || null,
          researchEnergizer: researchEnergizer || null,
          doctoralPull: doctoralPull || null,
          fieldOfInterest: fieldOfInterest || null,
          fieldOfInterestOther:
            fieldOfInterest === "Other" ? fieldOfInterestOther.trim() : null,
          consentAccepted: true,
          websiteHoneypot: honeypot,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          extractErrorMessage(
            data,
            "Unable to save your enquiry right now. Please try again.",
          ),
        );
        return;
      }
      const parsed = data as {
        inquiryId: string;
        leadToken: string;
        part2Completed?: boolean;
      };
      setPhone(normalizedPhone);
      setInquiryId(parsed.inquiryId);
      setLeadToken(parsed.leadToken);
      setPart2Completed(Boolean(parsed.part2Completed));
      if (continueToPart2) {
        setStep(2);
      } else {
        setConfirmed(true);
      }
    } catch {
      setError(
        "Network error while submitting your enquiry. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitPart2 = async () => {
    setError(null);
    if (!inquiryId || !leadToken) {
      setError("Please complete Part 1 first.");
      setStep(1);
      return;
    }
    if (!discoveryCallInterest) {
      setError("Please choose whether you'd like a free discovery call.");
      return;
    }
    if (!referralSource) {
      setError("Please tell us how you heard about Incepto Scholars.");
      return;
    }

    setBusy(true);
    try {
      const res = await fetch(`/api/app/leads/${inquiryId}/part2`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          leadToken,
          priorActions,
          planProblemReaction: planProblemReaction || null,
          consistentEffortDriver: consistentEffortDriver || null,
          academicPerformance: academicPerformance || null,
          professionalSituation: professionalSituation || null,
          fundingPlan: fundingPlan || null,
          startTimeline: startTimeline || null,
          mentoringFit: mentoringFit || null,
          discoveryCallInterest,
          referralSource,
        }),
      });
      const data: unknown = await res.json().catch(() => null);
      if (!res.ok) {
        setError(
          extractErrorMessage(
            data,
            "Unable to save Part 2 details right now. Your Part 1 enquiry is already saved.",
          ),
        );
        return;
      }
      setPart2Completed(true);
      setConfirmed(true);
    } catch {
      setError(
        "Network error while updating Part 2. Your Part 1 enquiry is already saved.",
      );
    } finally {
      setBusy(false);
    }
  };

  const handleChangeEmail = () => {
    setVerifiedEmail(null);
    setVerificationToken(null);
    setOtpSent(false);
    setOtpCode("");
    setOtpDeliveryHint(null);
    setInquiryId(null);
    setLeadToken(null);
    setPart2Completed(false);
    setConfirmed(false);
    setError(null);
    setStep(0);
  };

  const progressValue = confirmed ? 4 : step + 1;

  return (
    <section
      id="lead-questionnaire"
      className="lead-carousel-section"
      aria-label="PhD Readiness Questionnaire"
    >
      <div className="page-wrap">
        <div className="lead-carousel-shell">
          <div className="lead-carousel-card">
            <div className="lead-carousel-header">
              <div>
                <p className="lead-carousel-eyebrow">
                  {confirmed
                    ? "ENQUIRY RECEIVED"
                    : "QUICK DOCTORAL READINESS CHECK"}
                </p>
                <h2 className="lead-carousel-title">
                  {confirmed
                    ? `Thank you, ${fullName.trim() || "Scholar"}!`
                    : "Tell us where you are in your doctoral journey."}
                </h2>
              </div>
              {verifiedEmail && !confirmed ? (
                <div className="lead-verified-chip">
                  <span>✓ {verifiedEmail}</span>
                  {!inquiryId ? (
                    <button
                      type="button"
                      className="lead-chip-link"
                      onClick={handleChangeEmail}
                    >
                      Change
                    </button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Hidden honeypot for spam bots */}
            <div className="sr-only" aria-hidden="true">
              <label htmlFor={`${baseId}-website`}>Leave empty</label>
              <input
                id={`${baseId}-website`}
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={honeypot}
                onChange={(e) => setHoneypot(e.target.value)}
              />
            </div>

            {confirmed ? (
              <div className="lead-confirmation-body">
                <p className="lead-confirmation-text">
                  {part2Completed
                    ? "We've received your full enquiry and optional readiness details. Our academic mentoring team will review your profile and reach out shortly on your email or WhatsApp."
                    : "We've received your enquiry! Our academic mentoring team will review your profile and reach out shortly on your email or WhatsApp."}
                </p>
                {!part2Completed && inquiryId && leadToken ? (
                  <div className="lead-confirmation-actions">
                    <button
                      type="button"
                      className="button button-gold"
                      onClick={() => {
                        setConfirmed(false);
                        setError(null);
                        setStep(2);
                      }}
                    >
                      Have 1 more minute? Add optional Part 2 details →
                    </button>
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="lead-carousel-viewport">
                <div className="lead-carousel-slide" data-step={step}>
                  {step === 0 ? (
                    <div className="lead-step-verify">
                      <p className="lead-step-intro">
                        Start by verifying your email once — we&apos;ll pre-fill
                        your name if available, and you can edit it next.
                      </p>
                      <div className="lead-verify-grid">
                        <div className="lead-verify-otp-col">
                          <div className="lead-carousel-field">
                            <label
                              className="lead-carousel-label"
                              htmlFor={`${baseId}-email`}
                            >
                              Email address *
                            </label>
                            <div className="lead-inline-row">
                              <input
                                id={`${baseId}-email`}
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                className="lead-carousel-input"
                                value={email}
                                disabled={otpSent || busy}
                                onChange={(e) => setEmail(e.target.value)}
                              />
                              {!otpSent ? (
                                <button
                                  type="button"
                                  className="button button-gold lead-inline-btn"
                                  disabled={busy}
                                  onClick={() => void handleRequestOtp()}
                                >
                                  {busy ? "Sending..." : "Send Code"}
                                </button>
                              ) : null}
                            </div>
                          </div>

                          {otpSent ? (
                            <div className="lead-carousel-field">
                              <label
                                className="lead-carousel-label"
                                htmlFor={`${baseId}-otp`}
                              >
                                6-digit verification code *
                              </label>
                              <div className="lead-inline-row">
                                <input
                                  id={`${baseId}-otp`}
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="one-time-code"
                                  maxLength={6}
                                  placeholder="123456"
                                  className="lead-carousel-input lead-otp-input"
                                  value={otpCode}
                                  disabled={busy}
                                  onChange={(e) =>
                                    setOtpCode(
                                      e.target.value
                                        .replace(/\D/g, "")
                                        .slice(0, 6),
                                    )
                                  }
                                />
                                <button
                                  type="button"
                                  className="button button-navy lead-inline-btn"
                                  disabled={busy}
                                  onClick={() => void handleVerifyOtp()}
                                >
                                  {busy ? "Checking..." : "Verify & Continue →"}
                                </button>
                              </div>
                              <div className="lead-otp-meta">
                                {otpDeliveryHint ? (
                                  <span>{otpDeliveryHint}</span>
                                ) : null}
                                <span className="lead-otp-links">
                                  <button
                                    type="button"
                                    className="lead-text-link"
                                    disabled={resendCooldown > 0 || busy}
                                    onClick={() => void handleRequestOtp()}
                                  >
                                    {resendCooldown > 0
                                      ? `Resend in ${resendCooldown}s`
                                      : "Resend code"}
                                  </button>
                                  <button
                                    type="button"
                                    className="lead-text-link"
                                    onClick={() => {
                                      setOtpSent(false);
                                      setOtpCode("");
                                      setOtpDeliveryHint(null);
                                      setError(null);
                                    }}
                                  >
                                    Change email
                                  </button>
                                </span>
                              </div>
                            </div>
                          ) : null}

                          {turnstileEnabled ? (
                            <div className="lead-turnstile-wrap">
                              <TurnstileWidget
                                enabled={turnstileEnabled}
                                siteKey={turnstileSiteKey}
                                resetKey={turnstileResetKey}
                                onToken={(token) => setTurnstileToken(token)}
                                onExpire={() => setTurnstileToken("")}
                              />
                            </div>
                          ) : null}
                        </div>

                        {googleClientId ? (
                          <div className="lead-verify-google-col">
                            <span className="lead-or-divider">or</span>
                            <div className="lead-google-btn-wrap">
                              <p className="lead-carousel-label">
                                Verify instantly with Google
                              </p>
                              <div ref={googleButtonRef} />
                            </div>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  {step === 1 ? (
                    <div className="lead-step-body">
                      <div className="lead-form-grid">
                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-fullname`}
                          >
                            Full Name *
                          </label>
                          <input
                            id={`${baseId}-fullname`}
                            type="text"
                            autoComplete="name"
                            placeholder="Your full name"
                            className="lead-carousel-input"
                            value={fullName}
                            onChange={(e) => setFullName(e.target.value)}
                          />
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-phone`}
                          >
                            Phone/Whatsapp (10 digits) *
                          </label>
                          <input
                            id={`${baseId}-phone`}
                            type="tel"
                            inputMode="numeric"
                            autoComplete="tel"
                            placeholder="9876543210"
                            className="lead-carousel-input"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                          />
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q4`}
                          >
                            {LEAD_QUESTIONS.phdJourney}
                          </label>
                          <select
                            id={`${baseId}-q4`}
                            className="lead-carousel-select"
                            value={phdJourney}
                            onChange={(e) => setPhdJourney(e.target.value)}
                          >
                            <option value="">Select an option</option>
                            {LEAD_PHD_JOURNEY_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q5`}
                          >
                            {LEAD_QUESTIONS.researchEnergizer}
                          </label>
                          <select
                            id={`${baseId}-q5`}
                            className="lead-carousel-select"
                            value={researchEnergizer}
                            onChange={(e) =>
                              setResearchEnergizer(e.target.value)
                            }
                          >
                            <option value="">Select an option</option>
                            {LEAD_RESEARCH_ENERGIZER_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q6`}
                          >
                            {LEAD_QUESTIONS.doctoralPull}
                          </label>
                          <select
                            id={`${baseId}-q6`}
                            className="lead-carousel-select"
                            value={doctoralPull}
                            onChange={(e) => setDoctoralPull(e.target.value)}
                          >
                            <option value="">Select an option</option>
                            {LEAD_DOCTORAL_PULL_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q7`}
                          >
                            {LEAD_QUESTIONS.fieldOfInterest}
                          </label>
                          <div className="lead-field-combo">
                            <select
                              id={`${baseId}-q7`}
                              className="lead-carousel-select"
                              value={fieldOfInterest}
                              onChange={(e) =>
                                setFieldOfInterest(e.target.value)
                              }
                            >
                              <option value="">Select an option</option>
                              {LEAD_FIELD_OF_INTEREST_OPTIONS.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                            {fieldOfInterest === "Other" ? (
                              <input
                                type="text"
                                aria-label="Specify your field of interest"
                                placeholder="Write your field"
                                className="lead-carousel-input"
                                value={fieldOfInterestOther}
                                onChange={(e) =>
                                  setFieldOfInterestOther(e.target.value)
                                }
                              />
                            ) : null}
                          </div>
                        </div>
                      </div>

                      <div className="lead-carousel-footer">
                        <label className="lead-consent-row">
                          <input
                            type="checkbox"
                            checked={consentAccepted}
                            onChange={(e) =>
                              setConsentAccepted(e.target.checked)
                            }
                          />
                          <span>{LEAD_CONSENT_TEXT}</span>
                        </label>
                        <div className="lead-action-group">
                          <button
                            type="button"
                            className="button button-outline-navy lead-action-btn"
                            disabled={busy}
                            onClick={() => void handleSubmitPart1(false)}
                          >
                            {busy ? "Saving..." : "Submit Enquiry"}
                          </button>
                          <button
                            type="button"
                            className="button button-gold lead-action-btn"
                            disabled={busy}
                            onClick={() => void handleSubmitPart1(true)}
                          >
                            {busy ? "Saving..." : "Continue to Part 2 →"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {step === 2 ? (
                    <div className="lead-step-body">
                      <div className="lead-form-grid">
                        <NavyMultiSelect
                          id={`${baseId}-q8`}
                          label={LEAD_QUESTIONS.priorActions}
                          options={LEAD_PRIOR_ACTIONS_OPTIONS}
                          selected={priorActions}
                          onChange={setPriorActions}
                        />

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q9`}
                          >
                            When your original plan hits a real problem,
                            what&apos;s closest to how you&apos;d react?
                          </label>
                          <select
                            id={`${baseId}-q9`}
                            className="lead-carousel-select"
                            value={planProblemReaction}
                            onChange={(e) =>
                              setPlanProblemReaction(e.target.value)
                            }
                          >
                            <option value="">Select an option</option>
                            {LEAD_PLAN_PROBLEM_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q10`}
                          >
                            On a months-long effort, what kept you going when it
                            got tedious or slow?
                          </label>
                          <select
                            id={`${baseId}-q10`}
                            className="lead-carousel-select"
                            value={consistentEffortDriver}
                            onChange={(e) =>
                              setConsistentEffortDriver(e.target.value)
                            }
                          >
                            <option value="">Select an option</option>
                            {LEAD_CONSISTENT_EFFORT_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q11`}
                          >
                            {LEAD_QUESTIONS.academicPerformance}
                          </label>
                          <select
                            id={`${baseId}-q11`}
                            className="lead-carousel-select"
                            value={academicPerformance}
                            onChange={(e) =>
                              setAcademicPerformance(e.target.value)
                            }
                          >
                            <option value="">Select an option</option>
                            {LEAD_ACADEMIC_PERFORMANCE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q12`}
                          >
                            {LEAD_QUESTIONS.professionalSituation}
                          </label>
                          <select
                            id={`${baseId}-q12`}
                            className="lead-carousel-select"
                            value={professionalSituation}
                            onChange={(e) =>
                              setProfessionalSituation(e.target.value)
                            }
                          >
                            <option value="">Select an option</option>
                            {LEAD_PROFESSIONAL_SITUATION_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="lead-carousel-footer">
                        <span className="lead-part2-note">
                          Part 2 is optional — your Part 1 enquiry is already
                          saved.
                        </span>
                        <div className="lead-action-group">
                          <button
                            type="button"
                            className="button button-outline-navy lead-action-btn"
                            onClick={() => {
                              setError(null);
                              setConfirmed(true);
                            }}
                          >
                            Skip &amp; Finish
                          </button>
                          <button
                            type="button"
                            className="button button-gold lead-action-btn"
                            onClick={() => {
                              setError(null);
                              setStep(3);
                            }}
                          >
                            Next: Final 5 Questions →
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {step === 3 ? (
                    <div className="lead-step-body">
                      <div className="lead-form-grid">
                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q13`}
                          >
                            {LEAD_QUESTIONS.fundingPlan}
                          </label>
                          <select
                            id={`${baseId}-q13`}
                            className="lead-carousel-select"
                            value={fundingPlan}
                            onChange={(e) => setFundingPlan(e.target.value)}
                          >
                            <option value="">Select an option</option>
                            {LEAD_FUNDING_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q14`}
                          >
                            {LEAD_QUESTIONS.startTimeline}
                          </label>
                          <select
                            id={`${baseId}-q14`}
                            className="lead-carousel-select"
                            value={startTimeline}
                            onChange={(e) => setStartTimeline(e.target.value)}
                          >
                            <option value="">Select an option</option>
                            {LEAD_START_TIMELINE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field lead-carousel-field--wide">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q15`}
                          >
                            Mentors guide &amp; review, while the research and
                            writing stay yours. Does this match what you want?
                          </label>
                          <select
                            id={`${baseId}-q15`}
                            className="lead-carousel-select"
                            value={mentoringFit}
                            onChange={(e) => setMentoringFit(e.target.value)}
                          >
                            <option value="">Select an option</option>
                            {LEAD_MENTORING_FIT_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q16`}
                          >
                            {LEAD_QUESTIONS.discoveryCallInterest} *
                          </label>
                          <select
                            id={`${baseId}-q16`}
                            className="lead-carousel-select"
                            value={discoveryCallInterest}
                            onChange={(e) =>
                              setDiscoveryCallInterest(e.target.value)
                            }
                          >
                            <option value="">Select an option</option>
                            {LEAD_DISCOVERY_CALL_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="lead-carousel-field">
                          <label
                            className="lead-carousel-label"
                            htmlFor={`${baseId}-q17`}
                          >
                            {LEAD_QUESTIONS.referralSource} *
                          </label>
                          <select
                            id={`${baseId}-q17`}
                            className="lead-carousel-select"
                            value={referralSource}
                            onChange={(e) => setReferralSource(e.target.value)}
                          >
                            <option value="">Select an option</option>
                            {LEAD_REFERRAL_SOURCE_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="lead-carousel-footer">
                        <span className="lead-part2-note">
                          Fields marked * are required to finish Part 2.
                        </span>
                        <div className="lead-action-group">
                          <button
                            type="button"
                            className="button button-outline-navy lead-action-btn"
                            disabled={busy}
                            onClick={() => {
                              setError(null);
                              setStep(2);
                            }}
                          >
                            ← Back
                          </button>
                          <button
                            type="button"
                            className="button button-gold lead-action-btn"
                            disabled={busy}
                            onClick={() => void handleSubmitPart2()}
                          >
                            {busy ? "Saving..." : "Complete & Update Enquiry"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ) : null}
                </div>
              </div>
            )}

            {error ? (
              <p className="lead-carousel-error" role="alert">
                {error}
              </p>
            ) : null}
          </div>

          <div
            className="lead-progress-wrap"
            role="progressbar"
            aria-label="Questionnaire progress"
            aria-valuemin={1}
            aria-valuemax={4}
            aria-valuenow={progressValue}
          >
            {PROGRESS_CHUNKS.map((chunk) => {
              const isCompleted = confirmed || chunk.id < step;
              const isActive = !confirmed && chunk.id === step;
              const stateClass = isCompleted
                ? "is-complete"
                : isActive
                  ? "is-active"
                  : "";
              return (
                <div
                  key={chunk.id}
                  className={`lead-progress-chunk ${stateClass}`}
                >
                  <span className="lead-progress-bar" />
                  <span className="lead-progress-label">{chunk.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
