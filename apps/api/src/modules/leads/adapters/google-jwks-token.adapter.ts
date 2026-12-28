import { createPublicKey, type JsonWebKey, verify } from "node:crypto";
import {
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import type {
  GoogleIdTokenPort,
  VerifiedGoogleIdentity,
} from "../ports/google-id-token.port.js";

interface GoogleJwk extends JsonWebKey {
  kid?: string;
  alg?: string;
  use?: string;
}

interface GoogleJwksResponse {
  keys?: GoogleJwk[];
}

interface GoogleJwtHeader {
  alg?: string;
  kid?: string;
}

interface GoogleJwtPayload {
  iss?: string;
  aud?: string;
  exp?: number;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
}

const GOOGLE_JWKS_URL = "https://www.googleapis.com/oauth2/v3/certs";
const ALLOWED_ISSUERS = new Set([
  "https://accounts.google.com",
  "accounts.google.com",
]);

function parseBase64UrlJson<T>(segment: string): T | null {
  try {
    const raw = Buffer.from(segment, "base64url").toString("utf8");
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export class GoogleJwksTokenAdapter implements GoogleIdTokenPort {
  private cachedKeys: Map<string, GoogleJwk> = new Map();
  private cacheExpiresAtMs = 0;

  constructor(
    private readonly clientId: string | undefined,
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly jwksUrl = GOOGLE_JWKS_URL,
  ) {}

  async verify(idToken: string): Promise<VerifiedGoogleIdentity> {
    if (!this.clientId) {
      throw new ServiceUnavailableException(
        "Google Sign-In is not configured on this server.",
      );
    }

    const parts = idToken.split(".");
    if (parts.length !== 3) {
      throw new UnauthorizedException("Invalid Google ID token format.");
    }
    const [headerSeg, payloadSeg, sigSeg] = parts;
    if (!headerSeg || !payloadSeg || !sigSeg) {
      throw new UnauthorizedException("Invalid Google ID token segments.");
    }

    const header = parseBase64UrlJson<GoogleJwtHeader>(headerSeg);
    const payload = parseBase64UrlJson<GoogleJwtPayload>(payloadSeg);
    if (!header || !payload || header.alg !== "RS256" || !header.kid) {
      throw new UnauthorizedException("Unsupported Google ID token header.");
    }

    let jwk = await this.getJwk(header.kid, false);
    if (!jwk) {
      jwk = await this.getJwk(header.kid, true);
    }
    if (!jwk) {
      throw new UnauthorizedException("Unable to find matching Google key.");
    }

    const publicKey = createPublicKey({ key: jwk, format: "jwk" });
    const signedData = Buffer.from(`${headerSeg}.${payloadSeg}`, "utf8");
    const signature = Buffer.from(sigSeg, "base64url");
    const validSignature = verify(
      "RSA-SHA256",
      signedData,
      publicKey,
      signature,
    );
    if (!validSignature) {
      throw new UnauthorizedException("Invalid Google ID token signature.");
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== "number" || payload.exp <= nowSeconds) {
      throw new UnauthorizedException("Google ID token has expired.");
    }
    if (payload.aud !== this.clientId) {
      throw new UnauthorizedException("Google ID token audience mismatch.");
    }
    if (!payload.iss || !ALLOWED_ISSUERS.has(payload.iss)) {
      throw new UnauthorizedException("Google ID token issuer mismatch.");
    }
    const isVerified =
      payload.email_verified === true || payload.email_verified === "true";
    if (!isVerified || typeof payload.email !== "string") {
      throw new UnauthorizedException("Google account email is not verified.");
    }

    const email = payload.email.trim().toLowerCase();
    const fullName =
      typeof payload.name === "string" && payload.name.trim().length > 0
        ? payload.name.trim()
        : null;
    return { email, fullName };
  }

  private async getJwk(
    kid: string,
    forceRefresh: boolean,
  ): Promise<GoogleJwk | undefined> {
    if (forceRefresh || Date.now() >= this.cacheExpiresAtMs) {
      const response = await this.fetchImpl(this.jwksUrl);
      if (!response.ok) {
        throw new ServiceUnavailableException(
          "Unable to fetch Google verification keys.",
        );
      }
      const data = (await response.json()) as GoogleJwksResponse;
      const next = new Map<string, GoogleJwk>();
      for (const key of data.keys ?? []) {
        if (typeof key.kid === "string") {
          next.set(key.kid, key);
        }
      }
      this.cachedKeys = next;

      const cacheControl = response.headers.get("cache-control") ?? "";
      const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
      const maxAgeSeconds = maxAgeMatch?.[1] ? Number(maxAgeMatch[1]) : 3600;
      this.cacheExpiresAtMs = Date.now() + Math.max(60, maxAgeSeconds) * 1000;
    }
    return this.cachedKeys.get(kid);
  }
}
