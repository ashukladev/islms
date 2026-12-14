export function forwardedIp(req: Record<string, unknown>): string {
  const headers = req.headers as
    | Record<string, string | string[] | undefined>
    | undefined;
  const forwarded = headers?.["x-forwarded-for"];
  if (typeof forwarded === "string") {
    return forwarded.split(",")[0]?.trim() || "unknown";
  }
  if (typeof headers?.["x-real-ip"] === "string") {
    return headers["x-real-ip"];
  }
  return typeof req.ip === "string" ? req.ip : "unknown";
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
 * should not consume login/TOTP buckets must explicitly skip all four.
 */
export const SKIP_ALL_AUTH_THROTTLE = {
  loginIp: true,
  loginAccount: true,
  totpIp: true,
  totpAccount: true,
};
