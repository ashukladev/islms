"use client";

import { type FormEvent, useState } from "react";

type LoginRole = "student" | "mentor" | "admin";

const loginRoles: Array<{
  value: LoginRole;
  label: string;
  email: string;
}> = [
  { value: "student", label: "Student", email: "student@incepto.local" },
  { value: "mentor", label: "Mentor", email: "mentor@incepto.local" },
  { value: "admin", label: "Admin", email: "admin@incepto.local" },
];

export function LoginForm() {
  const [role, setRole] = useState<LoginRole>("student");
  const [email, setEmail] = useState("student@incepto.local");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const activeRoleLabel =
    role === "admin" ? "Admin" : role === "mentor" ? "Mentor" : "Student";

  function selectRole(loginRole: (typeof loginRoles)[number]) {
    setRole(loginRole.value);
    setEmail(loginRole.email);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/app/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          turnstileToken: "local-development-bypass",
        }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) {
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
      } else if (session.principal.role === "student") {
        window.location.assign("/scholars");
      } else if (session.principal.role === "mentor") {
        window.location.assign("/admin/mentor");
      } else {
        window.location.assign("/admin");
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <div className="login-role-tabs" role="tablist" aria-label="Login role">
        {loginRoles.map((loginRole) => (
          <button
            key={loginRole.value}
            className={role === loginRole.value ? "active" : ""}
            type="button"
            role="tab"
            aria-selected={role === loginRole.value}
            onClick={() => selectRole(loginRole)}
          >
            {loginRole.label}
          </button>
        ))}
      </div>
      <h2 className="login-role-title">{activeRoleLabel} Login</h2>
      <form className="auth-form" onSubmit={submit}>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </label>
        <label>
          Password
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
          {loading ? "Signing in..." : "Sign in"}
        </button>
        <div className="demo-credentials">
          <strong>Local demo</strong>
          <span>Student: student@incepto.local</span>
          <span>Mentor: mentor@incepto.local</span>
          <span>Admin: admin@incepto.local</span>
          <span>Password: InceptoDemo123!</span>
        </div>
      </form>
    </>
  );
}
