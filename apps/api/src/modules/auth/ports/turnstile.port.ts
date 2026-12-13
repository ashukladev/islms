export interface TurnstilePort {
  verify(token: string, remoteIp?: string): Promise<boolean>;
}

export const TURNSTILE_PORT = Symbol("TURNSTILE_PORT");
