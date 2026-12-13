import { describe, expect, it } from "vitest";
import {
  LoginRequestSchema,
  PrincipalSchema,
  TotpVerifyRequestSchema,
} from "./auth.js";

describe("auth contracts", () => {
  it("normalizes login email and requires a strong password", () => {
    expect(
      LoginRequestSchema.parse({
        email: "  Scholar@Example.COM ",
        password: "long-secure-password",
        turnstileToken: "test-token",
      }),
    ).toMatchObject({ email: "scholar@example.com" });
    expect(() =>
      LoginRequestSchema.parse({
        email: "scholar@example.com",
        password: "short",
        turnstileToken: "test-token",
      }),
    ).toThrow();
  });

  it("requires a six-digit TOTP code", () => {
    expect(
      TotpVerifyRequestSchema.parse({
        code: "123456",
        turnstileToken: "test-token",
      }),
    ).toEqual({ code: "123456", turnstileToken: "test-token" });
    expect(() =>
      TotpVerifyRequestSchema.parse({
        code: "abcdef",
        turnstileToken: "test-token",
      }),
    ).toThrow();
  });

  it("restricts principal roles", () => {
    expect(() =>
      PrincipalSchema.parse({
        id: "user-1",
        role: "superadmin",
        twoFactorEnabled: true,
        suspended: false,
        emailVerified: true,
      }),
    ).toThrow();
  });
});
