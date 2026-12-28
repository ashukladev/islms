import { describe, expect, it } from "vitest";
import { parseApiEnv, parseWebEnv } from "./env.js";

describe("environment validation", () => {
  const apiEnv = {
    API_PORT: "3001",
    SITE_URL: "http://localhost:3000",
    DATABASE_URL: "postgresql://incepto:test@localhost:5432/incepto",
    BETTER_AUTH_SECRET: "test-secret-that-is-at-least-32-characters",
    BETTER_AUTH_URL: "http://localhost:3001/api/auth",
    TURNSTILE_SECRET_KEY: "test-turnstile-secret",
    TURNSTILE_SITE_KEY: "test-turnstile-site",
  };

  it("requires a valid TCP port", () => {
    expect(parseApiEnv(apiEnv).API_PORT).toBe(3001);
    for (const value of [undefined, "", "0", "65536", "1.5", "abc"]) {
      expect(() => parseApiEnv({ ...apiEnv, API_PORT: value })).toThrow();
    }
  });

  it("requires an absolute HTTP(S) site URL", () => {
    const webEnv = {};
    expect(
      parseWebEnv({
        ...webEnv,
        SITE_URL: "http://localhost:3000",
      }).SITE_URL,
    ).toBe("http://localhost:3000");
    expect(
      parseWebEnv({ ...webEnv, SITE_URL: "https://example.com" }).SITE_URL,
    ).toBe("https://example.com");
    for (const value of [undefined, "", "/relative", "ftp://example.com"]) {
      expect(() => parseWebEnv({ ...webEnv, SITE_URL: value })).toThrow();
    }
  });

  it("requires auth database and conditional Turnstile settings", () => {
    expect(() => parseApiEnv({ ...apiEnv, DATABASE_URL: undefined })).toThrow();
    expect(() =>
      parseApiEnv({ ...apiEnv, BETTER_AUTH_SECRET: "short" }),
    ).toThrow();
    expect(
      parseApiEnv({
        ...apiEnv,
        TURNSTILE_ENABLED: "0",
        TURNSTILE_SECRET_KEY: "",
        TURNSTILE_SITE_KEY: "",
      }).TURNSTILE_ENABLED,
    ).toBe("0");
    expect(() =>
      parseApiEnv({
        ...apiEnv,
        TURNSTILE_ENABLED: "1",
        TURNSTILE_SECRET_KEY: "",
      }),
    ).toThrow();
    expect(() =>
      parseApiEnv({
        ...apiEnv,
        TURNSTILE_ENABLED: "1",
        TURNSTILE_SITE_KEY: undefined,
      }),
    ).toThrow();
  });

  it("defaults Turnstile off, tightens login rate limits, and validates bootstrap admin env", () => {
    const parsed = parseApiEnv(apiEnv);
    expect(parsed.TURNSTILE_ENABLED).toBe("0");
    expect(parsed.LOCAL_TURNSTILE_BYPASS).toBe("0");
    expect(parsed.AUTH_LOGIN_RATE_LIMIT).toBe(15);
    expect(parsed.AUTH_LOGIN_RATE_WINDOW_SECONDS).toBe(60);
    expect(parsed.AUTH_TOTP_RATE_LIMIT).toBe(20);
    expect(parsed.AUTH_TOTP_RATE_WINDOW_SECONDS).toBe(60);
    expect(parsed.AUTH_LOCKOUT_MAX_ATTEMPTS).toBe(5);
    expect(parsed.AUTH_LOCKOUT_DURATION_SECONDS).toBe(900);
    expect(parsed.BOOTSTRAP_ADMIN_NAME).toBe("Incepto Administrator");

    const withEmptyBootstrap = parseApiEnv({
      ...apiEnv,
      BOOTSTRAP_ADMIN_EMAIL: "",
      BOOTSTRAP_ADMIN_PASSWORD: "",
      BOOTSTRAP_ADMIN_NAME: "",
    });
    expect(withEmptyBootstrap.BOOTSTRAP_ADMIN_EMAIL).toBeUndefined();
    expect(withEmptyBootstrap.BOOTSTRAP_ADMIN_PASSWORD).toBeUndefined();
    expect(withEmptyBootstrap.BOOTSTRAP_ADMIN_NAME).toBe(
      "Incepto Administrator",
    );

    expect(() =>
      parseApiEnv({
        ...apiEnv,
        BOOTSTRAP_ADMIN_EMAIL: "admin@ashukla.dev",
        BOOTSTRAP_ADMIN_PASSWORD: "short",
      }),
    ).toThrow();

    expect(
      parseWebEnv({
        SITE_URL: "http://localhost:3000",
        API_PROXY_URL: "http://127.0.0.1:3001",
      }),
    ).toMatchObject({
      API_PROXY_URL: "http://127.0.0.1:3001",
      TURNSTILE_ENABLED: "0",
      LOCAL_LEAD_OTP_DEV_BYPASS: "0",
    });
  });

  it("validates optional Google Sign-In, OTP email, and Google Sheets sync env settings", () => {
    const defaults = parseApiEnv(apiEnv);
    expect(defaults.GOOGLE_SHEETS_SYNC_ENABLED).toBe("0");
    expect(defaults.GOOGLE_SHEETS_SHEET_NAME).toBe("Form Responses 1");
    expect(defaults.LOCAL_LEAD_OTP_DEV_BYPASS).toBe("0");
    expect(defaults.LEAD_RATE_LIMIT).toBe(10);
    expect(defaults.LEAD_RATE_WINDOW_SECONDS).toBe(60);

    expect(() =>
      parseApiEnv({
        ...apiEnv,
        GOOGLE_SHEETS_SYNC_ENABLED: "1",
      }),
    ).toThrow();

    expect(() =>
      parseApiEnv({
        ...apiEnv,
        GOOGLE_SHEETS_SYNC_ENABLED: "1",
        GOOGLE_SHEETS_SPREADSHEET_ID: "sheet-123",
        GOOGLE_SERVICE_ACCOUNT_EMAIL: "bot@project.iam.gserviceaccount.com",
      }),
    ).toThrow();

    const enabled = parseApiEnv({
      ...apiEnv,
      GOOGLE_SHEETS_SYNC_ENABLED: "1",
      GOOGLE_SHEETS_SPREADSHEET_ID: "sheet-123",
      GOOGLE_SERVICE_ACCOUNT_EMAIL: "bot@project.iam.gserviceaccount.com",
      GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY:
        "-----BEGIN PRIVATE KEY-----\\nKEY\\n-----END PRIVATE KEY-----",
      GOOGLE_CLIENT_ID: "123.apps.googleusercontent.com",
    });
    expect(enabled.GOOGLE_SHEETS_SYNC_ENABLED).toBe("1");
    expect(enabled.GOOGLE_CLIENT_ID).toBe("123.apps.googleusercontent.com");
  });
});
