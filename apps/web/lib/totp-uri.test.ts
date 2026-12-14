import { describe, expect, it } from "vitest";
import {
  formatRecoveryCodesText,
  formatTotpSecret,
  parseTotpUri,
} from "./totp-uri";

describe("totp-uri helpers", () => {
  it("parses Better Auth otpauth URIs into manual setup fields", () => {
    const uri =
      "otpauth://totp/Incepto%20Scholars:admin%40incepto.local?secret=0JKWMU3LHFRWMTRN05EFISLUJN2DEVKI&issuer=Incepto+Scholars&digits=6&period=30";

    expect(parseTotpUri(uri)).toEqual({
      account: "admin@incepto.local",
      issuer: "Incepto Scholars",
      secret: "0JKWMU3LHFRWMTRN05EFISLUJN2DEVKI",
      digits: 6,
      period: 30,
    });
  });

  it("returns null for invalid or secret-less URIs", () => {
    expect(parseTotpUri("https://example.com")).toBeNull();
    expect(parseTotpUri("otpauth://totp/Test?issuer=Test")).toBeNull();
  });

  it("formats Base32 secrets in 4-character groups", () => {
    expect(formatTotpSecret("0JKWMU3LHFRW")).toBe("0JKW MU3L HFRW");
  });

  it("formats numbered recovery codes for download", () => {
    const text = formatRecoveryCodesText(["mYjoA-4DCrI", "SglyA-Pxo01"]);
    expect(text).toContain("01. mYjoA-4DCrI");
    expect(text).toContain("02. SglyA-Pxo01");
  });
});
