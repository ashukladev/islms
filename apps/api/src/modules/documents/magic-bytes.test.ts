import { DOCUMENT_SIZE_LIMITS } from "@incepto/contracts";
import { describe, expect, it } from "vitest";
import { detectAllowedMagicBytes } from "./magic-bytes.js";

describe("detectAllowedMagicBytes", () => {
  it("detects PDF, PNG, and JPG signatures with correct size limits", () => {
    const pdf = detectAllowedMagicBytes(Buffer.from("%PDF-1.7\n..."));
    expect(pdf?.fileType).toBe("pdf");
    expect(pdf?.mimeType).toBe("application/pdf");
    expect(pdf?.maxBytes).toBe(DOCUMENT_SIZE_LIMITS.docMaxBytes);

    const png = detectAllowedMagicBytes(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
    );
    expect(png?.fileType).toBe("png");
    expect(png?.maxBytes).toBe(DOCUMENT_SIZE_LIMITS.overallMaxBytes);

    const jpg = detectAllowedMagicBytes(
      Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00]),
    );
    expect(jpg?.fileType).toBe("jpg");
    expect(jpg?.maxBytes).toBe(DOCUMENT_SIZE_LIMITS.overallMaxBytes);
  });

  it("detects OOXML DOCX, PPTX, and XLSX ZIP signatures", () => {
    const zipHeader = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

    expect(
      detectAllowedMagicBytes(
        Buffer.concat([zipHeader, Buffer.from("word/document.xml")]),
      )?.fileType,
    ).toBe("docx");
    expect(
      detectAllowedMagicBytes(
        Buffer.concat([zipHeader, Buffer.from("ppt/slides/slide1.xml")]),
      )?.fileType,
    ).toBe("pptx");
    expect(
      detectAllowedMagicBytes(
        Buffer.concat([zipHeader, Buffer.from("xl/workbook.xml")]),
      )?.fileType,
    ).toBe("xlsx");
  });

  it("rejects empty buffers, plain text, and executable MZ signatures", () => {
    expect(detectAllowedMagicBytes(Buffer.alloc(0))).toBeNull();
    expect(detectAllowedMagicBytes(Buffer.from("not a pdf"))).toBeNull();
    expect(
      detectAllowedMagicBytes(Buffer.from([0x4d, 0x5a, 0x90, 0x00])),
    ).toBeNull();
  });
});
