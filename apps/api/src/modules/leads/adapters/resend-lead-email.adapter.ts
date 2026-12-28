import { Logger, ServiceUnavailableException } from "@nestjs/common";
import type {
  LeadEmailDeliveryResult,
  LeadEmailPort,
} from "../ports/lead-email.port.js";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) {
    return "***";
  }
  const visible = local.slice(0, 2);
  return `${visible}***@${domain}`;
}

export class ResendLeadEmailAdapter implements LeadEmailPort {
  private readonly logger = new Logger(ResendLeadEmailAdapter.name);

  constructor(
    private readonly apiKey: string | undefined,
    private readonly fromEmail: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async sendOtp(input: {
    email: string;
    code: string;
    expiresInMinutes: number;
  }): Promise<LeadEmailDeliveryResult> {
    if (!this.apiKey) {
      if (process.env.NODE_ENV === "production") {
        throw new ServiceUnavailableException(
          "Email verification delivery is not configured.",
        );
      }
      this.logger.warn(
        `[DEV OTP] RESEND_API_KEY unset — verification code for ${maskEmail(input.email)}: ${input.code} (expires in ${input.expiresInMinutes}m)`,
      );
      return { deliveryMode: "dev_console" };
    }

    const textBody = [
      "Your Incepto Scholars verification code:",
      "",
      input.code,
      "",
      `This code expires in ${input.expiresInMinutes} minutes. If you did not request this code, you can ignore this email.`,
    ].join("\n");

    const htmlBody = [
      '<div style="font-family:Inter,Arial,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#1b2a4a;">',
      '<h2 style="margin:0 0 12px;font-family:Georgia,serif;">Verify your email</h2>',
      '<p style="margin:0 0 16px;font-size:14px;line-height:1.5;">Use the 6-digit code below to continue your Incepto Scholars doctoral readiness enquiry.</p>',
      `<div style="background:#1b2a4a;color:#fafaf8;padding:16px 20px;border-radius:8px;font-size:28px;font-weight:700;letter-spacing:6px;text-align:center;">${input.code}</div>`,
      `<p style="margin:16px 0 0;font-size:12px;color:#556070;">This code expires in ${input.expiresInMinutes} minutes. If you did not request this email, please disregard it.</p>`,
      "</div>",
    ].join("");

    const response = await this.fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: this.fromEmail,
        to: [input.email],
        subject: `${input.code} is your Incepto Scholars verification code`,
        text: textBody,
        html: htmlBody,
      }),
    });

    if (!response.ok) {
      this.logger.error(
        `Resend OTP delivery failed with HTTP ${response.status} for ${maskEmail(input.email)}.`,
      );
      throw new ServiceUnavailableException(
        "Unable to send verification code right now. Please try again.",
      );
    }

    return { deliveryMode: "resend" };
  }
}
