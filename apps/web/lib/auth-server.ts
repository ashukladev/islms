import type { Principal, UserRole } from "@incepto/contracts";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export interface AuthSession {
  authenticated: boolean;
  principal: Principal | null;
}

export async function getAuthSession(): Promise<AuthSession> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");
  const apiUrl = (process.env.API_PROXY_URL ?? "http://127.0.0.1:3001").replace(
    /\/$/,
    "",
  );

  let response: Response;
  try {
    response = cookieHeader
      ? await fetch(`${apiUrl}/auth/session`, {
          cache: "no-store",
          headers: { cookie: cookieHeader },
        })
      : await fetch(`${apiUrl}/auth/session`, { cache: "no-store" });
  } catch {
    return { authenticated: false, principal: null };
  }
  if (!response.ok) {
    return { authenticated: false, principal: null };
  }

  return (await response.json()) as AuthSession;
}

export async function getTwoFactorChallengePending(): Promise<boolean> {
  const cookieStore = await cookies();
  const cookieHeader = cookieStore
    .getAll()
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");
  if (!cookieHeader) {
    return false;
  }
  const apiUrl = (process.env.API_PROXY_URL ?? "http://127.0.0.1:3001").replace(
    /\/$/,
    "",
  );

  try {
    const response = await fetch(`${apiUrl}/auth/totp/challenge`, {
      cache: "no-store",
      headers: { cookie: cookieHeader },
    });
    if (!response.ok) {
      return false;
    }
    const payload = (await response.json()) as { pending?: boolean };
    return payload.pending === true;
  } catch {
    return false;
  }
}

export async function requirePrincipal(allowedRoles: UserRole[]) {
  const session = await getAuthSession();
  if (!session.authenticated || !session.principal) {
    redirect("/login");
  }
  if (!allowedRoles.includes(session.principal.role)) {
    redirect(
      session.principal.role === "student"
        ? "/scholars"
        : session.principal.role === "mentor"
          ? "/admin/mentor"
          : "/admin",
    );
  }
  return session.principal;
}
