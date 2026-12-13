"use client";

import { type FormEvent, useState } from "react";

export function SetupTotpForm() {
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [setupPayload, setSetupPayload] = useState<Record<
    string,
    unknown
  > | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function setup(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/app/auth/totp/setup", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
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

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/app/auth/totp/verify", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          turnstileToken: "local-development-bypass",
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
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
    } finally {
      setLoading(false);
    }
  }

  if (setupPayload) {
    const totpUri =
      typeof setupPayload.totpURI === "string"
        ? setupPayload.totpURI
        : typeof setupPayload.uri === "string"
          ? setupPayload.uri
          : "";
    const backupCodes = Array.isArray(setupPayload.backupCodes)
      ? setupPayload.backupCodes.filter(
          (code): code is string => typeof code === "string",
        )
      : [];

    return (
      <div className="setup-steps">
        <div>
          <h2>1. Add to your authenticator</h2>
          {totpUri ? (
            <>
              <p>
                Copy this setup URI into an authenticator app that supports
                manual setup.
              </p>
              <textarea
                className="setup-uri"
                readOnly
                value={totpUri}
                aria-label="TOTP setup URI"
              />
            </>
          ) : (
            <p>
              The authenticator setup payload was returned, but no display URI
              was present.
            </p>
          )}
        </div>
        {backupCodes.length ? (
          <div>
            <h2>2. Save backup codes</h2>
            <div className="backup-codes">
              {backupCodes.map((backupCode) => (
                <code key={backupCode}>{backupCode}</code>
              ))}
            </div>
          </div>
        ) : null}
        <form className="auth-form" onSubmit={verify}>
          <h2>{backupCodes.length ? "3." : "2."} Verify your authenticator</h2>
          <label>
            Six-digit code
            <input
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              value={code}
              onChange={(event) => setCode(event.target.value)}
              required
            />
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
            {loading ? "Verifying..." : "Verify and continue"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <form className="auth-form" onSubmit={setup}>
      <label>
        Admin password
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete="current-password"
          required
        />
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
        {loading ? "Preparing..." : "Start TOTP setup"}
      </button>
    </form>
  );
}
