export function extractClientIp(input: {
  xForwardedFor?: string | null | undefined;
  xRealIp?: string | null | undefined;
  fallbackIp?: string | undefined;
  trustProxyHops?: number;
}): string {
  const trustProxyHops = input.trustProxyHops ?? 1;
  if (trustProxyHops > 0 && typeof input.xForwardedFor === "string") {
    const parts = input.xForwardedFor
      .split(",")
      .map((entry) => entry.trim())
      .filter(Boolean);
    if (parts.length > 0) {
      const index = Math.max(0, parts.length - trustProxyHops);
      return parts[index] ?? "unknown";
    }
  }
  if (trustProxyHops > 0 && typeof input.xRealIp === "string") {
    return input.xRealIp.trim() || "unknown";
  }
  return typeof input.fallbackIp === "string" && input.fallbackIp
    ? input.fallbackIp
    : "unknown";
}

export function forwardedIp(
  req: {
    headers?: Record<string, string | string[] | undefined>;
    ip?: string;
  },
  trustProxyHops = 1,
): string {
  const headers = req.headers;
  const xff = headers?.["x-forwarded-for"];
  const xRealIp = headers?.["x-real-ip"];
  return extractClientIp({
    xForwardedFor: Array.isArray(xff) ? xff.join(", ") : xff,
    xRealIp: Array.isArray(xRealIp) ? xRealIp[0] : xRealIp,
    fallbackIp: req.ip,
    trustProxyHops,
  });
}

export function accountKey(
  req: Record<string, unknown>,
  cookieHashName: string,
): string {
  const body = req.body as Record<string, unknown> | undefined;
  if (typeof body?.email === "string") {
    return `account:${body.email.trim().toLowerCase()}`;
  }
  const headers = req.headers as
    | Record<string, string | string[] | undefined>
    | undefined;
  const cookie = headers?.cookie;
  if (typeof cookie === "string") {
    let hash = 0;
    for (let index = 0; index < cookie.length; index += 1) {
      hash = (hash * 31 + cookie.charCodeAt(index)) | 0;
    }
    return `${cookieHashName}:${hash}`;
  }
  return `${cookieHashName}:unknown`;
}

/**
 * Named throttlers configured in AuthModule. @nestjs/throttler ignores bare
 * `@SkipThrottle()` when named throttlers are used, so controllers/routes that
 * should not consume login/TOTP/lead buckets must explicitly skip them all.
 */
export const SKIP_ALL_AUTH_THROTTLE = {
  loginIp: true,
  loginAccount: true,
  totpIp: true,
  totpAccount: true,
  leadIp: true,
  leadEmail: true,
};

export const SKIP_NON_LEAD_THROTTLE = {
  loginIp: true,
  loginAccount: true,
  totpIp: true,
  totpAccount: true,
};
