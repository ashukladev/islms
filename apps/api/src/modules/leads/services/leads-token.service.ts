import { createHmac, timingSafeEqual } from "node:crypto";
import type { LeadEmailVerifiedVia } from "@incepto/contracts";

interface VerificationTokenPayload {
  v: 1;
  purpose: "lead_email_verify";
  email: string;
  verifiedVia: LeadEmailVerifiedVia;
  exp: number;
}

interface LeadOwnerTokenPayload {
  v: 1;
  purpose: "lead_inquiry_owner";
  inquiryId: string;
  email: string;
  exp: number;
}

const VERIFICATION_TTL_SECONDS = 45 * 60;
const LEAD_OWNER_TTL_SECONDS = 2 * 60 * 60;

export class LeadsTokenService {
  constructor(private readonly secret: string) {}

  issueVerificationToken(input: {
    email: string;
    verifiedVia: LeadEmailVerifiedVia;
  }): string {
    const payload: VerificationTokenPayload = {
      v: 1,
      purpose: "lead_email_verify",
      email: input.email.trim().toLowerCase(),
      verifiedVia: input.verifiedVia,
      exp: Math.floor(Date.now() / 1000) + VERIFICATION_TTL_SECONDS,
    };
    return this.sign(payload);
  }

  verifyVerificationToken(token: string): {
    email: string;
    verifiedVia: LeadEmailVerifiedVia;
  } | null {
    const payload = this.verify<VerificationTokenPayload>(token);
    if (
      payload?.v !== 1 ||
      payload.purpose !== "lead_email_verify" ||
      typeof payload.email !== "string" ||
      (payload.verifiedVia !== "google" && payload.verifiedVia !== "otp")
    ) {
      return null;
    }
    return { email: payload.email, verifiedVia: payload.verifiedVia };
  }

  issueLeadToken(input: { inquiryId: string; email: string }): string {
    const payload: LeadOwnerTokenPayload = {
      v: 1,
      purpose: "lead_inquiry_owner",
      inquiryId: input.inquiryId,
      email: input.email.trim().toLowerCase(),
      exp: Math.floor(Date.now() / 1000) + LEAD_OWNER_TTL_SECONDS,
    };
    return this.sign(payload);
  }

  verifyLeadToken(
    token: string,
    expectedInquiryId: string,
  ): { inquiryId: string; email: string } | null {
    const payload = this.verify<LeadOwnerTokenPayload>(token);
    if (
      payload?.v !== 1 ||
      payload.purpose !== "lead_inquiry_owner" ||
      payload.inquiryId !== expectedInquiryId ||
      typeof payload.email !== "string"
    ) {
      return null;
    }
    return { inquiryId: payload.inquiryId, email: payload.email };
  }

  private sign(payload: object): string {
    const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
      "base64url",
    );
    const sig = createHmac("sha256", this.secret)
      .update(encoded)
      .digest("base64url");
    return `${encoded}.${sig}`;
  }

  private verify<T extends { exp?: number }>(token: string): T | null {
    const dotIndex = token.lastIndexOf(".");
    if (dotIndex <= 0) {
      return null;
    }
    const encoded = token.slice(0, dotIndex);
    const sig = token.slice(dotIndex + 1);
    if (!encoded || !sig) {
      return null;
    }
    const expected = createHmac("sha256", this.secret).update(encoded).digest();
    let actual: Buffer;
    try {
      actual = Buffer.from(sig, "base64url");
    } catch {
      return null;
    }
    if (
      actual.length !== expected.length ||
      !timingSafeEqual(actual, expected)
    ) {
      return null;
    }
    try {
      const parsed = JSON.parse(
        Buffer.from(encoded, "base64url").toString("utf8"),
      ) as T;
      const nowSeconds = Math.floor(Date.now() / 1000);
      if (typeof parsed.exp !== "number" || parsed.exp <= nowSeconds) {
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }
}
