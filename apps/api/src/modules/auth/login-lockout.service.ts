import { randomUUID } from "node:crypto";
import { type Database, verifications } from "@incepto/db";
import { Inject, Injectable, Optional } from "@nestjs/common";
import { desc, eq } from "drizzle-orm";
import { AUTH_DATABASE } from "./database.token.js";

export interface LockoutStatus {
  locked: boolean;
  remainingSeconds: number;
  attempts: number;
}

interface LockoutStatePayload {
  attempts: number;
  lockedUntil: string | null;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function parseState(raw: string): LockoutStatePayload {
  try {
    const parsed = JSON.parse(raw) as Partial<LockoutStatePayload>;
    return {
      attempts:
        typeof parsed.attempts === "number" && parsed.attempts > 0
          ? parsed.attempts
          : 0,
      lockedUntil:
        typeof parsed.lockedUntil === "string" ? parsed.lockedUntil : null,
    };
  } catch {
    return { attempts: 0, lockedUntil: null };
  }
}

@Injectable()
export class LoginLockoutService {
  private readonly maxAttempts: number;
  private readonly durationSeconds: number;

  constructor(
    @Inject(AUTH_DATABASE) private readonly db?: Database,
    @Optional() maxAttempts?: number,
    @Optional() durationSeconds?: number,
  ) {
    this.maxAttempts =
      maxAttempts ?? parsePositiveInt(process.env.AUTH_LOCKOUT_MAX_ATTEMPTS, 5);
    this.durationSeconds =
      durationSeconds ??
      parsePositiveInt(process.env.AUTH_LOCKOUT_DURATION_SECONDS, 900);
  }

  private keyFor(email: string): string {
    return `login-lockout:${email.trim().toLowerCase()}`;
  }

  async getStatus(email: string, now = new Date()): Promise<LockoutStatus> {
    if (!this.db) {
      return { locked: false, remainingSeconds: 0, attempts: 0 };
    }
    const identifier = this.keyFor(email);
    const [row] = await this.db
      .select({
        value: verifications.value,
        expiresAt: verifications.expiresAt,
      })
      .from(verifications)
      .where(eq(verifications.identifier, identifier))
      .orderBy(desc(verifications.createdAt))
      .limit(1);

    if (!row || row.expiresAt.getTime() <= now.getTime()) {
      return { locked: false, remainingSeconds: 0, attempts: 0 };
    }

    const state = parseState(row.value);
    if (state.lockedUntil) {
      const lockTime = new Date(state.lockedUntil).getTime();
      if (lockTime > now.getTime()) {
        return {
          locked: true,
          remainingSeconds: Math.ceil((lockTime - now.getTime()) / 1000),
          attempts: state.attempts,
        };
      }
      return { locked: false, remainingSeconds: 0, attempts: 0 };
    }

    return { locked: false, remainingSeconds: 0, attempts: state.attempts };
  }

  async recordFailure(email: string, now = new Date()): Promise<LockoutStatus> {
    if (!this.db) {
      return { locked: false, remainingSeconds: 0, attempts: 0 };
    }
    const identifier = this.keyFor(email);
    const current = await this.getStatus(email, now);
    if (current.locked) {
      return current;
    }

    const attempts = current.attempts + 1;
    const locked = attempts >= this.maxAttempts;
    const lockedUntil = locked
      ? new Date(now.getTime() + this.durationSeconds * 1000).toISOString()
      : null;
    const expiresAt = new Date(now.getTime() + this.durationSeconds * 1000);

    await this.db
      .delete(verifications)
      .where(eq(verifications.identifier, identifier));
    await this.db.insert(verifications).values({
      id: randomUUID(),
      identifier,
      value: JSON.stringify({ attempts, lockedUntil }),
      expiresAt,
      createdAt: now,
      updatedAt: now,
    });

    return {
      locked,
      remainingSeconds: locked ? this.durationSeconds : 0,
      attempts,
    };
  }

  async clear(email: string): Promise<void> {
    if (!this.db) {
      return;
    }
    await this.db
      .delete(verifications)
      .where(eq(verifications.identifier, this.keyFor(email)));
  }
}
