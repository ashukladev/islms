import { createHmac } from "node:crypto";
import { BadRequestException, HttpException } from "@nestjs/common";
import { APIError } from "better-auth";
import { describe, expect, it, vi } from "vitest";
import type { AuditService } from "./audit/audit.service.js";
import { AuthController } from "./auth.controller.js";
import type { AuthenticatedRequest } from "./auth.types.js";
import type { BetterAuthInstance } from "./better-auth.js";
import type { LoginLockoutService } from "./login-lockout.service.js";

function makeSignedCookie(value: string, secret: string): string {
  const sig = createHmac("sha256", secret).update(value).digest("base64");
  return encodeURIComponent(`${value}.${sig}`);
}

describe("AuthController 2FA challenge and recovery", () => {
  const secret = "test-secret-that-is-at-least-32-chars-long";

  function createController(verificationResult: { expiresAt: Date } | null) {
    const signInEmail = vi.fn().mockResolvedValue({
      response: { token: "session-token", user: { id: "admin-1" } },
      headers: new Headers(),
    });
    const verifyTOTP = vi.fn().mockResolvedValue({
      response: { token: "session-token", user: { id: "admin-1" } },
      headers: new Headers(),
    });
    const verifyBackupCode = vi.fn().mockResolvedValue({
      response: { token: "session-token", user: { id: "admin-1" } },
      headers: new Headers(),
    });
    const auth = {
      $context: Promise.resolve({
        secret,
        createAuthCookie: (name: string) => ({ name: `better-auth.${name}` }),
        internalAdapter: {
          findVerificationValue: vi.fn().mockResolvedValue(verificationResult),
        },
      }),
      api: {
        signInEmail,
        verifyTOTP,
        verifyBackupCode,
      },
    } as unknown as BetterAuthInstance;

    const audit = {
      record: vi.fn().mockResolvedValue(undefined),
    } as unknown as AuditService;

    const loginLockout = {
      getStatus: vi
        .fn()
        .mockResolvedValue({ locked: false, remainingSeconds: 0, attempts: 0 }),
      recordFailure: vi
        .fn()
        .mockResolvedValue({ locked: false, remainingSeconds: 0, attempts: 1 }),
      clear: vi.fn().mockResolvedValue(undefined),
    } as unknown as LoginLockoutService;

    return {
      controller: new AuthController(auth, audit, loginLockout),
      signInEmail,
      verifyTOTP,
      verifyBackupCode,
      audit,
      loginLockout,
    };
  }

  it("reports pending=false when two_factor cookie is absent or invalid", async () => {
    const { controller } = createController(null);
    await expect(
      controller.totpChallenge({ headers: {} } as AuthenticatedRequest),
    ).resolves.toEqual({ pending: false });
    await expect(
      controller.totpChallenge({
        headers: { cookie: "better-auth.two_factor=tampered.bad" },
      } as AuthenticatedRequest),
    ).resolves.toEqual({ pending: false });
  });

  it("reports pending=true when signed two_factor cookie matches active challenge", async () => {
    const { controller } = createController({
      expiresAt: new Date(Date.now() + 60_000),
    });
    const signed = makeSignedCookie("two-factor-token-123", secret);
    await expect(
      controller.totpChallenge({
        headers: { cookie: `better-auth.two_factor=${signed}` },
      } as AuthenticatedRequest),
    ).resolves.toEqual({ pending: true });
  });

  it("reports pending=false when challenge verification record is expired", async () => {
    const { controller } = createController({
      expiresAt: new Date(Date.now() - 10_000),
    });
    const signed = makeSignedCookie("two-factor-token-123", secret);
    await expect(
      controller.totpChallenge({
        headers: { cookie: `better-auth.two_factor=${signed}` },
      } as AuthenticatedRequest),
    ).resolves.toEqual({ pending: false });
  });

  it("forwards turnstileToken in verifyTotp and maps Better Auth APIError", async () => {
    const { controller, verifyTOTP } = createController(null);
    const response = { setHeader: vi.fn() };

    await controller.verifyTotp(
      { headers: {} } as AuthenticatedRequest,
      response,
      { code: "123456", turnstileToken: "local-development-bypass" },
    );
    expect(verifyTOTP).toHaveBeenCalledWith(
      expect.objectContaining({
        body: {
          code: "123456",
          trustDevice: false,
          turnstileToken: "local-development-bypass",
        },
      }),
    );

    verifyTOTP.mockRejectedValueOnce(
      new APIError("BAD_REQUEST", { message: "Invalid code" }),
    );
    await expect(
      controller.verifyTotp({ headers: {} } as AuthenticatedRequest, response, {
        code: "000000",
        turnstileToken: "local-development-bypass",
      }),
    ).rejects.toMatchObject({
      status: 400,
      message: "Invalid code",
    });
    expect(new HttpException("Invalid code", 400)).toBeInstanceOf(
      HttpException,
    );
  });

  it("accepts formatted backup recovery codes and rejects malformed codes", async () => {
    const { controller, verifyBackupCode } = createController(null);
    const response = { setHeader: vi.fn() };

    await controller.recoveryTotp(
      { headers: {} } as AuthenticatedRequest,
      response,
      { code: "mYjoA-4DCrI", turnstileToken: "local-development-bypass" },
    );
    expect(verifyBackupCode).toHaveBeenCalledWith(
      expect.objectContaining({
        body: {
          code: "mYjoA-4DCrI",
          trustDevice: false,
          disableSession: false,
          turnstileToken: "local-development-bypass",
        },
      }),
    );

    await expect(
      controller.recoveryTotp(
        { headers: {} } as AuthenticatedRequest,
        response,
        { code: "bad!", turnstileToken: "local-development-bypass" },
      ),
    ).rejects.toThrow(BadRequestException);
  });

  it("enforces DB-backed lockout, clears on success, and records failures on invalid credentials", async () => {
    const { controller, signInEmail, loginLockout, audit } =
      createController(null);
    const response = { setHeader: vi.fn() };

    await controller.login({ headers: {} } as AuthenticatedRequest, response, {
      email: "admin@ashukla.dev",
      password: "ValidPassword123!",
    });
    expect(loginLockout.clear).toHaveBeenCalledWith("admin@ashukla.dev");

    (loginLockout.getStatus as ReturnType<typeof vi.fn>).mockResolvedValueOnce({
      locked: true,
      remainingSeconds: 600,
      attempts: 5,
    });
    await expect(
      controller.login({ headers: {} } as AuthenticatedRequest, response, {
        email: "admin@ashukla.dev",
        password: "ValidPassword123!",
      }),
    ).rejects.toMatchObject({ status: 429 });
    expect(audit.record).toHaveBeenCalledWith(
      expect.objectContaining({ action: "auth.login.locked" }),
    );

    signInEmail.mockRejectedValueOnce(
      new APIError("UNAUTHORIZED", { message: "Invalid email or password" }),
    );
    (
      loginLockout.recordFailure as ReturnType<typeof vi.fn>
    ).mockResolvedValueOnce({
      locked: true,
      remainingSeconds: 900,
      attempts: 5,
    });
    await expect(
      controller.login({ headers: {} } as AuthenticatedRequest, response, {
        email: "admin@ashukla.dev",
        password: "WrongPassword123!",
      }),
    ).rejects.toMatchObject({ status: 429 });
  });
});
