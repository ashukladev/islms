export const GOOGLE_ID_TOKEN_PORT = Symbol("GOOGLE_ID_TOKEN_PORT");

export interface VerifiedGoogleIdentity {
  email: string;
  fullName: string | null;
}

export interface GoogleIdTokenPort {
  verify(idToken: string): Promise<VerifiedGoogleIdentity>;
}
