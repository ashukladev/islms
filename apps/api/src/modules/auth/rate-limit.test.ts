import { describe, expect, it } from "vitest";
import { accountKey, forwardedIp } from "./rate-limit.js";

describe("auth rate-limit keys", () => {
  it("uses the first trusted forwarded IP", () => {
    expect(
      forwardedIp({
        headers: { "x-forwarded-for": "203.0.113.10, 10.0.0.1" },
        ip: "10.0.0.1",
      }),
    ).toBe("203.0.113.10");
  });

  it("normalizes login account keys", () => {
    expect(
      accountKey({ body: { email: "  Scholar@Example.COM " } }, "login"),
    ).toBe("account:scholar@example.com");
  });

  it("uses a non-secret hash for TOTP challenge cookie keys", () => {
    const first = accountKey(
      { headers: { cookie: "better-auth.two_factor=opaque" } },
      "totp",
    );
    const second = accountKey(
      { headers: { cookie: "better-auth.two_factor=opaque" } },
      "totp",
    );
    expect(first).toBe(second);
    expect(first).not.toContain("opaque");
  });
});
