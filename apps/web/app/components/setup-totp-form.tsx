"use client";

import Image from "next/image";
import QRCode from "qrcode";
import { type FormEvent, useEffect, useState } from "react";
import {
  formatRecoveryCodesText,
  formatTotpSecret,
  parseTotpUri,
} from "../../lib/totp-uri";
import { TurnstileWidget } from "./turnstile-widget";

export interface SetupTotpFormProps {
  turnstileEnabled?: boolean;
  turnstileSiteKey?: string | undefined;
}

export function SetupTotpForm({
  turnstileEnabled = false,
  turnstileSiteKey,
}: SetupTotpFormProps) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [code, setCode] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [setupPayload, setSetupPayload] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [qrError, setQrError] = useState(false);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);
  const [savedConfirmed, setSavedConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const totpUri =
    setupPayload && typeof setupPayload.totpURI === "string"
      ? setupPayload.totpURI
      : setupPayload && typeof setupPayload.uri === "string"
        ? setupPayload.uri
        : "";
  const parsedTotp = totpUri ? parseTotpUri(totpUri) : null;
  const backupCodes =
    setupPayload && Array.isArray(setupPayload.backupCodes)
      ? setupPayload.backupCodes.filter(
          (item): item is string => typeof item === "string",
        )
      : [];

  useEffect(() => {
    let cancelled = false;
    if (!totpUri) {
      setQrDataUrl("");
      setQrError(false);
      return;
    }

    const navy = getComputedStyle(document.documentElement)
      .getPropertyValue("--brand-navy")
      .trim();

    void QRCode.toDataURL(totpUri, {
      width: 220,
      margin: 2,
      errorCorrectionLevel: "M",
      color: {
        dark: navy || undefined,
      },
    })
      .then((dataUrl) => {
        if (!cancelled) {
          setQrDataUrl(dataUrl);
          setQrError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setQrDataUrl("");
          setQrError(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [totpUri]);

  async function setup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSavedConfirmed(false);
    setCode("");
    try {
      const response = await fetch("/api/app/auth/totp/setup", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
        if (response.status === 429) {
          throw new Error(
            "Too many attempts. Please wait a moment and try again.",
          );
        }
        throw new Error(
          typeof payload?.message === "string"
            ? payload.message
            : "TOTP setup could not be started.",
        );
      }
      setSetupPayload(payload);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "TOTP setup failed.");
    } finally {
      setLoading(false);
    }
  }

  async function copySecret() {
    if (!parsedTotp?.secret) {
      return;
    }
    try {
      await navigator.clipboard.writeText(parsedTotp.secret);
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } catch {
      setError("Could not copy setup key. Please select and copy it manually.");
    }
  }

  async function copyBackupCodes() {
    if (!backupCodes.length) {
      return;
    }
    try {
      await navigator.clipboard.writeText(backupCodes.join("\n"));
      setCopiedCodes(true);
      setTimeout(() => setCopiedCodes(false), 2000);
    } catch {
      setError("Could not copy recovery codes. Please use Download .txt.");
    }
  }

  function downloadBackupCodes() {
    if (!backupCodes.length) {
      return;
    }
    const content = formatRecoveryCodesText(backupCodes);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "incepto-admin-recovery-codes.txt";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (backupCodes.length > 0 && !savedConfirmed) {
      setError(
        "Please confirm that you have saved your backup recovery codes before activating 2FA.",
      );
      return;
    }
    if (code.length !== 6) {
      setError("Enter the 6-digit code from your authenticator app.");
      return;
    }
    if (turnstileEnabled && !turnstileToken) {
      setError("Please complete the verification check before activating 2FA.");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const requestBody: { code: string; turnstileToken?: string } = { code };
      if (turnstileEnabled && turnstileToken) {
        requestBody.turnstileToken = turnstileToken;
      }
      const response = await fetch("/api/app/auth/totp/verify", {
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

  const activeStep = setupPayload ? 2 : 1;

  return (
    <div className="setup-totp-container">
      <ol className="totp-steps" aria-label="2FA setup progress">
        <li className={activeStep === 1 ? "active" : "done"}>
          <span className="totp-step-num">1</span>
          <span>Confirm identity</span>
        </li>
        <li className={activeStep === 2 ? "active" : ""}>
          <span className="totp-step-num">2</span>
          <span>Scan QR &amp; save codes</span>
        </li>
        <li>
          <span className="totp-step-num">3</span>
          <span>Verify authenticator</span>
        </li>
      </ol>

      {setupPayload ? (
        <div className="setup-steps">
          <section className="totp-panel">
            <h2>1. Scan QR code with your authenticator app</h2>
            <p className="totp-panel-copy">
              Open Google Authenticator, Authy, 1Password, or Apple Passwords
              and scan this code.
            </p>

            <div className="totp-qr-layout">
              <div className="qr-frame">
                {qrDataUrl ? (
                  <Image
                    src={qrDataUrl}
                    alt={`Authenticator QR code for ${parsedTotp?.account ?? "admin"}`}
                    width={200}
                    height={200}
                    unoptimized
                  />
                ) : qrError ? (
                  <p className="totp-qr-fallback">
                    QR preview unavailable. Use the manual setup key below.
                  </p>
                ) : (
                  <p className="totp-qr-fallback">Generating QR code...</p>
                )}
              </div>

              <div className="totp-qr-meta">
                <p className="totp-meta-label">Account details</p>
                <dl className="totp-meta-list">
                  <div>
                    <dt>Issuer</dt>
                    <dd>{parsedTotp?.issuer ?? "Incepto Scholars"}</dd>
                  </div>
                  <div>
                    <dt>Account</dt>
                    <dd>{parsedTotp?.account ?? "Administrator"}</dd>
                  </div>
                  <div>
                    <dt>Algorithm</dt>
                    <dd>
                      SHA-1 · {parsedTotp?.digits ?? 6} digits ·{" "}
                      {parsedTotp?.period ?? 30}s
                    </dd>
                  </div>
                </dl>
              </div>
            </div>

            {parsedTotp ? (
              <details className="manual-secret-details">
                <summary>
                  Can&apos;t scan the QR code? Enter setup key manually
                </summary>
                <div className="manual-secret-card">
                  <div>
                    <span className="totp-meta-label">Setup key (Base32)</span>
                    <code className="manual-secret-code">
                      {formatTotpSecret(parsedTotp.secret)}
                    </code>
                  </div>
                  <button
                    type="button"
                    className="button button-secondary totp-small-btn"
                    onClick={copySecret}
                  >
                    {copiedSecret ? "Copied ✓" : "Copy key"}
                  </button>
                </div>
              </details>
            ) : null}
          </section>

          {backupCodes.length ? (
            <section className="totp-panel">
              <div className="totp-panel-head">
                <div>
                  <h2>2. Save your backup recovery codes</h2>
                  <p className="totp-panel-copy">
                    Store these one-time recovery codes in a password manager or
                    offline vault. They are shown only once.
                  </p>
                </div>
                <div className="totp-actions-row">
                  <button
                    type="button"
                    className="button button-secondary totp-small-btn"
                    onClick={copyBackupCodes}
                  >
                    {copiedCodes ? "Copied all ✓" : "Copy all"}
                  </button>
                  <button
                    type="button"
                    className="button button-secondary totp-small-btn"
                    onClick={downloadBackupCodes}
                  >
                    Download .txt
                  </button>
                </div>
              </div>

              <ol
                className="backup-codes-grid"
                aria-label="Backup recovery codes"
              >
                {backupCodes.map((backupCode, index) => (
                  <li key={backupCode} className="backup-code-item">
                    <span className="backup-code-index">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <code>{backupCode}</code>
                  </li>
                ))}
              </ol>

              <label className="totp-confirm-check">
                <input
                  type="checkbox"
                  checked={savedConfirmed}
                  onChange={(event) => {
                    setSavedConfirmed(event.target.checked);
                    if (event.target.checked) {
                      setError("");
                    }
                  }}
                />
                <span>I have saved these recovery codes in a safe place</span>
              </label>
            </section>
          ) : null}

          <form className="auth-form totp-panel" onSubmit={verify}>
            <h2>
              {backupCodes.length ? "3." : "2."} Enter the 6-digit verification
              code
            </h2>
            <p className="totp-panel-copy">
              Enter the current 6-digit code displayed in your authenticator app
              to finish activating two-factor authentication.
            </p>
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
              {loading ? "Verifying..." : "Verify and activate 2FA"}
            </button>
          </form>
        </div>
      ) : (
        <form className="auth-form" onSubmit={setup}>
          <p className="totp-panel-copy">
            Confirm your administrator password to generate your authenticator
            QR code and one-time recovery codes.
          </p>
          <label>
            Administrator password
            <div className="password-input-wrap">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle-btn"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((prev) => !prev)}
              >
                {showPassword ? (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                    <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                    <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
                    <line x1="1" y1="1" x2="23" y2="23" />
                  </svg>
                ) : (
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
              </button>
            </div>
          </label>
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
            {loading ? "Generating QR secret..." : "Continue to QR setup"}
          </button>
        </form>
      )}
    </div>
  );
}
