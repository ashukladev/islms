import { describe, expect, it } from "vitest";
import {
  LoginRequestSchema,
  PrincipalSchema,
  TotpChallengeResponseSchema,
  TotpRecoveryRequestSchema,
  TotpVerifyRequestSchema,
} from "./auth.js";

describe("auth contracts", () => {
  it("normalizes login email, accepts optional turnstileToken, and requires a strong password", () => {
    expect(
      LoginRequestSchema.parse({
        email: "  Scholar@Example.COM ",
        password: "long-secure-password",
        turnstileToken: "test-token",
      }),
    ).toMatchObject({ email: "scholar@example.com" });
    expect(
      LoginRequestSchema.parse({
        email: "scholar@example.com",
        password: "long-secure-password",
      }),
    ).toEqual({
      email: "scholar@example.com",
      password: "long-secure-password",
    });
    expect(() =>
      LoginRequestSchema.parse({
        email: "scholar@example.com",
        password: "short",
        turnstileToken: "test-token",
      }),
    ).toThrow();
  });

  it("requires a six-digit TOTP code with optional turnstileToken", () => {
    expect(
      TotpVerifyRequestSchema.parse({
        code: "123456",
        turnstileToken: "test-token",
      }),
    ).toEqual({ code: "123456", turnstileToken: "test-token" });
    expect(TotpVerifyRequestSchema.parse({ code: "123456" })).toEqual({
      code: "123456",
    });
    expect(() =>
      TotpVerifyRequestSchema.parse({
        code: "abcdef",
        turnstileToken: "test-token",
      }),
    ).toThrow();
  });

  it("accepts formatted backup recovery codes with optional turnstileToken and rejects invalid ones", () => {
    expect(
      TotpRecoveryRequestSchema.parse({
        code: " mYjoA-4DCrI ",
        turnstileToken: "test-token",
      }),
    ).toEqual({ code: "mYjoA-4DCrI", turnstileToken: "test-token" });
    expect(TotpRecoveryRequestSchema.parse({ code: "mYjoA-4DCrI" })).toEqual({
      code: "mYjoA-4DCrI",
    });
    expect(() =>
      TotpRecoveryRequestSchema.parse({
        code: "bad!",
        turnstileToken: "test-token",
      }),
    ).toThrow();
    expect(TotpChallengeResponseSchema.parse({ pending: true })).toEqual({
      pending: true,
    });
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
