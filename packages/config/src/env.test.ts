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

  it("requires auth database and Turnstile settings", () => {
    expect(() => parseApiEnv({ ...apiEnv, DATABASE_URL: undefined })).toThrow();
    expect(() =>
      parseApiEnv({ ...apiEnv, BETTER_AUTH_SECRET: "short" }),
    ).toThrow();
    expect(() =>
      parseApiEnv({ ...apiEnv, TURNSTILE_SECRET_KEY: "" }),
    ).toThrow();
  });

  it("defaults local Turnstile bypass off and validates API proxy URL", () => {
    const parsed = parseApiEnv(apiEnv);
    expect(parsed.LOCAL_TURNSTILE_BYPASS).toBe("0");
    expect(parsed.AUTH_LOGIN_RATE_LIMIT).toBe(30);
    expect(parsed.AUTH_LOGIN_RATE_WINDOW_SECONDS).toBe(60);
    expect(parsed.AUTH_TOTP_RATE_LIMIT).toBe(20);
    expect(parsed.AUTH_TOTP_RATE_WINDOW_SECONDS).toBe(60);
    expect(
      parseWebEnv({
        SITE_URL: "http://localhost:3000",
        API_PROXY_URL: "http://127.0.0.1:3001",
      }).API_PROXY_URL,
    ).toBe("http://127.0.0.1:3001");
  });
});
