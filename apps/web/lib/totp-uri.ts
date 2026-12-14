export interface ParsedTotpUri {
  account: string;
  issuer: string;
  secret: string;
  digits: number;
  period: number;
}

export function parseTotpUri(totpUri: string): ParsedTotpUri | null {
  try {
    const parsed = new URL(totpUri);
    if (parsed.protocol !== "otpauth:" || parsed.hostname !== "totp") {
      return null;
    }

    const secret =
      parsed.searchParams.get("secret")?.trim().toUpperCase() ?? "";
    if (!secret) {
      return null;
    }

    const rawLabel = decodeURIComponent(parsed.pathname.replace(/^\/+/, ""));
    const colonIndex = rawLabel.indexOf(":");
    const labelIssuer =
      colonIndex >= 0 ? rawLabel.slice(0, colonIndex).trim() : "";
    const account =
      colonIndex >= 0 ? rawLabel.slice(colonIndex + 1).trim() : rawLabel.trim();
    const issuer =
      parsed.searchParams.get("issuer")?.trim() ||
      labelIssuer ||
      "Incepto Scholars";

    const digitsParam = Number(parsed.searchParams.get("digits") ?? "6");
    const periodParam = Number(parsed.searchParams.get("period") ?? "30");

    return {
      account: account || "admin",
      issuer,
      secret,
      digits:
        Number.isInteger(digitsParam) && digitsParam > 0 ? digitsParam : 6,
      period:
        Number.isInteger(periodParam) && periodParam > 0 ? periodParam : 30,
    };
  } catch {
    return null;
  }
}

export function formatTotpSecret(secret: string): string {
  const cleaned = secret.replace(/\s+/g, "").toUpperCase();
  return cleaned.match(/.{1,4}/g)?.join(" ") ?? cleaned;
}

export function formatRecoveryCodesText(codes: string[]): string {
  const lines = [
    "Incepto Scholars — Admin 2FA Backup Recovery Codes",
    "Each recovery code can be used once if you lose access to your authenticator app.",
    "Store this file in a secure password manager or offline vault.",
    "",
    ...codes.map(
      (code, index) => `${String(index + 1).padStart(2, "0")}. ${code}`,
    ),
    "",
  ];
  return lines.join("\n");
}
