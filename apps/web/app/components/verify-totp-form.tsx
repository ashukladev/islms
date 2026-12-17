"use client";

import Link from "next/link";
import { type FormEvent, useState } from "react";
import { TurnstileWidget } from "./turnstile-widget";

type VerifyMode = "totp" | "recovery";

export interface VerifyTotpFormProps {
  turnstileEnabled?: boolean;
  turnstileSiteKey?: string | undefined;
}

export function VerifyTotpForm({
  turnstileEnabled = false,
  turnstileSiteKey,
}: VerifyTotpFormProps) {
  const [mode, setMode] = useState<VerifyMode>("totp");
  const [code, setCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function switchMode(nextMode: VerifyMode) {
    setMode(nextMode);
    setError("");
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (turnstileEnabled && !turnstileToken) {
      setError("Please complete the verification check before continuing.");
      return;
    }
    setLoading(true);
    try {
      const endpoint =
        mode === "recovery"
          ? "/api/app/auth/totp/recovery"
          : "/api/app/auth/totp/verify";
      const submittedCode = mode === "recovery" ? recoveryCode.trim() : code;
      const requestBody: { code: string; turnstileToken?: string } = {
        code: submittedCode,
      };
      if (turnstileEnabled && turnstileToken) {
        requestBody.turnstileToken = turnstileToken;
      }

      const response = await fetch(endpoint, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestBody),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 429) {
          throw new Error(
            typeof payload?.message === "string"
              ? payload.message
              : "Too many verification attempts. Please wait a moment and try again.",
          );
        }
        throw new Error(
          typeof payload?.message === "string"
            ? payload.message
            : mode === "recovery"
              ? "The recovery code was not accepted."
              : "The verification code was not accepted.",
        );
      }
      window.location.assign("/admin");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Verification failed.",
      );
      if (turnstileEnabled) {
        setTurnstileToken("");
        setTurnstileResetKey((prev) => prev + 1);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div
        className="login-role-tabs totp-mode-tabs"
        role="tablist"
        aria-label="Verification method"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "totp"}
          className={mode === "totp" ? "active" : ""}
          onClick={() => switchMode("totp")}
        >
          Authenticator app
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "recovery"}
          className={mode === "recovery" ? "active" : ""}
          onClick={() => switchMode("recovery")}
        >
          Recovery code
        </button>
      </div>

      <form className="auth-form" onSubmit={verify}>
        {mode === "totp" ? (
          <label>
            6-digit authenticator code
            <input
              className="otp-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]{6}"
              maxLength={6}
              placeholder="000000"
              value={code}
              onChange={(event) =>
                setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
              }
              required
            />
          </label>
        ) : (
          <label>
            Backup recovery code
            <input
              className="otp-input recovery-code-input"
              type="text"
              autoComplete="off"
              spellCheck={false}
              placeholder="XXXXX-XXXXX"
              value={recoveryCode}
              onChange={(event) => setRecoveryCode(event.target.value)}
              required
            />
          </label>
        )}

        <TurnstileWidget
          enabled={turnstileEnabled}
          siteKey={turnstileSiteKey}
          resetKey={turnstileResetKey}
          onToken={(token) => {
            setTurnstileToken(token);
            setError("");
          }}
          onExpire={() => setTurnstileToken("")}
        />

        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}

        <button
          className="button button-primary"
          type="submit"
          disabled={loading}
        >
          {loading ? "Verifying..." : "Verify and continue"}
        </button>

        <Link href="/login" className="totp-back-link">
          ← Back to sign in
        </Link>
      </form>
    </>
  );
}
