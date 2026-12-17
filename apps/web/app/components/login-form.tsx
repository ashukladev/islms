"use client";

import { type FormEvent, useState } from "react";
import { TurnstileWidget } from "./turnstile-widget";

type LoginTab = "student" | "mentor";

export interface LoginFormProps {
  turnstileEnabled?: boolean;
  turnstileSiteKey?: string | undefined;
  isProduction?: boolean;
}

const loginTabs: Array<{
  value: LoginTab;
  label: string;
  devEmail: string;
  placeholder: string;
}> = [
  {
    value: "student",
    label: "Student",
    devEmail: "student@incepto.local",
    placeholder: "scholar@inceptoscholars.com",
  },
  {
    value: "mentor",
    label: "Mentor",
    devEmail: "mentor@incepto.local",
    placeholder: "mentor@inceptoscholars.com",
  },
];

export function LoginForm({
  turnstileEnabled = false,
  turnstileSiteKey,
  isProduction = false,
}: LoginFormProps) {
  const [tab, setTab] = useState<LoginTab>("student");
  const [isAdminLogin, setIsAdminLogin] = useState(false);
  const [email, setEmail] = useState(
    isProduction ? "" : "student@incepto.local",
  );
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const activeTab = loginTabs.find((item) => item.value === tab) ?? {
    value: "student" as const,
    label: "Student",
    devEmail: "student@incepto.local",
    placeholder: "scholar@inceptoscholars.com",
  };
  const activeRoleLabel = tab === "mentor" ? "Mentor" : "Student";
  const activeRoleCopy =
    tab === "mentor"
      ? "Assigned mentor entry for cohorts and doctoral scholars."
      : "Student entry for learning resources and submissions.";
  const emailPlaceholder =
    tab === "mentor" && isAdminLogin
      ? "admin@inceptoscholars.com"
      : activeTab.placeholder;

  function selectTab(loginTab: (typeof loginTabs)[number]) {
    setTab(loginTab.value);
    if (loginTab.value === "student") {
      setIsAdminLogin(false);
    }
    if (!isProduction) {
      setEmail(loginTab.devEmail);
    }
    setError("");
  }

  function toggleAdminLogin(checked: boolean) {
    setIsAdminLogin(checked);
    setError("");
    if (!isProduction) {
      if (checked && email === "mentor@incepto.local") {
        setEmail("admin@incepto.local");
      } else if (!checked && email === "admin@incepto.local") {
        setEmail("mentor@incepto.local");
      }
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    if (turnstileEnabled && !turnstileToken) {
      setError("Please complete the verification check before signing in.");
      return;
    }
    setLoading(true);

    try {
      const requestBody: {
        email: string;
        password: string;
        turnstileToken?: string;
      } = {
        email,
        password,
      };
      if (turnstileEnabled && turnstileToken) {
        requestBody.turnstileToken = turnstileToken;
      }

      const response = await fetch("/api/app/auth/login", {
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
              : "Too many sign-in attempts. Please wait a moment and try again.",
          );
        }
        throw new Error(
          typeof payload?.message === "string"
            ? payload.message
            : "Login failed. Check the email and password.",
        );
      }

      if (payload?.twoFactorRedirect || payload?.redirect === "two-factor") {
        window.location.assign("/verify-2fa");
        return;
      }

      const sessionResponse = await fetch("/api/app/auth/session", {
        credentials: "include",
        cache: "no-store",
      });
      if (!sessionResponse.ok) {
        throw new Error(
          "The account signed in, but the session could not be verified.",
        );
      }
      const session = (await sessionResponse.json()) as {
        authenticated: boolean;
        principal: {
          role: "student" | "mentor" | "admin";
          twoFactorEnabled: boolean;
        } | null;
      };
      if (!session.authenticated || !session.principal) {
        throw new Error("The account signed in, but no session was found.");
      }

      if (
        session.principal.role === "admin" &&
        !session.principal.twoFactorEnabled
      ) {
        window.location.assign("/setup-2fa");
      } else if (session.principal.role === "admin") {
        window.location.assign("/admin");
      } else if (session.principal.role === "student") {
        window.location.assign("/scholars");
      } else if (session.principal.role === "mentor") {
        window.location.assign(isAdminLogin ? "/admin" : "/admin/mentor");
      } else {
        window.location.assign("/admin");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Login failed.");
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
      <div className="login-role-tabs" role="tablist" aria-label="Login role">
        {loginTabs.map((loginTab) => (
          <button
            key={loginTab.value}
            className={tab === loginTab.value ? "active" : ""}
            type="button"
            role="tab"
            aria-selected={tab === loginTab.value}
            onClick={() => selectTab(loginTab)}
          >
            {loginTab.label}
          </button>
        ))}
      </div>
      <h2 className="login-role-title">{activeRoleLabel} Login</h2>
      <p className="login-role-subtitle">{activeRoleCopy}</p>
      <form className="auth-form" onSubmit={submit}>
        <label>
          {activeRoleLabel} Email Address
          <input
            type="email"
            value={email}
            placeholder={emailPlaceholder}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label>
          Password (min 12 characters)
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
        <button
          className="button button-primary pen-sign-in"
          type="submit"
          disabled={loading}
        >
          {loading ? "Signing in..." : "Sign In"}
        </button>
        {tab === "mentor" ? (
          <label className="login-admin-checkbox">
            <input
              type="checkbox"
              checked={isAdminLogin}
              onChange={(event) => toggleAdminLogin(event.target.checked)}
            />
            <span>Sign in as Administrator</span>
          </label>
        ) : null}
        {error ? (
          <p className="form-error" role="alert">
            {error}
          </p>
        ) : null}
        {!isProduction ? (
          <div className="pen-security-lockout" role="note">
            <span aria-hidden="true">⚠</span>
            <span>
              Attempt 1 of 5 · Prototype credentials must not be used in
              production.
            </span>
          </div>
        ) : null}
      </form>
    </>
  );
}
