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
});
