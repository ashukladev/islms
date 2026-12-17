import { afterEach, describe, expect, it, vi } from "vitest";
import { CloudflareTurnstileAdapter } from "./cloudflare-turnstile.adapter.js";

describe("CloudflareTurnstileAdapter", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("accepts a successful server verification", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ success: true }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );
    const adapter = new CloudflareTurnstileAdapter("test-secret");

    await expect(adapter.verify("test-token", "127.0.0.1")).resolves.toBe(true);
  });

  it("rejects missing or failed verification", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(
        async () =>
          new Response(JSON.stringify({ success: false }), {
            status: 200,
            headers: { "Content-Type": "application/json" },
          }),
      ),
    );
    const adapter = new CloudflareTurnstileAdapter("test-secret");

    await expect(adapter.verify("", "127.0.0.1")).resolves.toBe(false);
    await expect(adapter.verify("bad-token", "127.0.0.1")).resolves.toBe(false);
  });

  it("accepts only the explicit local bypass token outside production", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const previousNodeEnv = process.env.NODE_ENV;
    process.env.NODE_ENV = "test";
    const adapter = new CloudflareTurnstileAdapter(
      "test-secret",
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      true,
    );

    await expect(
      adapter.verify("local-development-bypass", "127.0.0.1"),
    ).resolves.toBe(true);
    await expect(adapter.verify("other-token", "127.0.0.1")).resolves.toBe(
      false,
    );
    expect(fetch).toHaveBeenCalledTimes(1);

    if (previousNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = previousNodeEnv;
    }
  });

  it("allows requests without calling Cloudflare when disabled", async () => {
    vi.stubGlobal("fetch", vi.fn());
    const adapter = new CloudflareTurnstileAdapter(
      "",
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      false,
      false,
    );

    await expect(adapter.verify("", "127.0.0.1")).resolves.toBe(true);
    expect(fetch).not.toHaveBeenCalled();
  });
});
