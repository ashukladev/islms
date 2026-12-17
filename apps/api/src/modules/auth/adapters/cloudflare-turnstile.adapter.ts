import type { TurnstilePort } from "../ports/turnstile.port.js";

export class CloudflareTurnstileAdapter implements TurnstilePort {
  constructor(
    private readonly secretKey: string,
    private readonly siteVerifyUrl = "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    private readonly localBypass = false,
    private readonly enabled = true,
  ) {}

  async verify(token: string, remoteIp?: string): Promise<boolean> {
    if (!this.enabled) {
      return true;
    }
    if (!token) {
      return false;
    }
    if (
      this.localBypass &&
      process.env.NODE_ENV !== "production" &&
      token === "local-development-bypass"
    ) {
      return true;
    }

    const body = new URLSearchParams({
      secret: this.secretKey,
      response: token,
    });
    if (remoteIp) {
      body.set("remoteip", remoteIp);
    }

    try {
      const response = await fetch(this.siteVerifyUrl, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body,
      });
      if (!response.ok) {
        return false;
      }
      const result = (await response.json()) as { success?: boolean };
      return result.success === true;
    } catch {
      return false;
    }
  }
}
