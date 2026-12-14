import {
  DOCUMENT_SIZE_LIMITS,
  type DocumentFileType,
} from "@incepto/contracts";

export interface DetectedFileSignature {
  fileType: DocumentFileType;
  mimeType: string;
  maxBytes: number;
}

const PDF_MAGIC = Buffer.from([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const ZIP_MAGIC = Buffer.from([0x50, 0x4b, 0x03, 0x04]);

function startsWithBytes(buffer: Buffer, signature: Buffer): boolean {
  if (buffer.length < signature.length) {
    return false;
  }
  return buffer.subarray(0, signature.length).equals(signature);
}

function detectOoxmlType(buffer: Buffer): DetectedFileSignature | null {
  if (!startsWithBytes(buffer, ZIP_MAGIC)) {
    return null;
  }
  // Inspect ZIP entry names in buffer to distinguish DOCX, PPTX, and XLSX.
  const latin1 = buffer.toString("latin1");
  if (latin1.includes("word/")) {
    return {
      fileType: "docx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      maxBytes: DOCUMENT_SIZE_LIMITS.docMaxBytes,
    };
  }
  if (latin1.includes("ppt/")) {
    return {
      fileType: "pptx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      maxBytes: DOCUMENT_SIZE_LIMITS.docMaxBytes,
    };
  }
  if (latin1.includes("xl/")) {
    return {
      fileType: "xlsx",
      mimeType:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      maxBytes: DOCUMENT_SIZE_LIMITS.docMaxBytes,
    };
  }
  return null;
}

export function detectAllowedMagicBytes(
  buffer: Buffer,
): DetectedFileSignature | null {
  if (buffer.length === 0) {
    return null;
  }

  if (startsWithBytes(buffer, PDF_MAGIC)) {
    return {
      fileType: "pdf",
      mimeType: "application/pdf",
      maxBytes: DOCUMENT_SIZE_LIMITS.docMaxBytes,
    };
  }

  if (startsWithBytes(buffer, PNG_MAGIC)) {
    return {
      fileType: "png",
      mimeType: "image/png",
      maxBytes: DOCUMENT_SIZE_LIMITS.overallMaxBytes,
    };
  }

  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return {
      fileType: "jpg",
      mimeType: "image/jpeg",
      maxBytes: DOCUMENT_SIZE_LIMITS.overallMaxBytes,
    };
  }

  return detectOoxmlType(buffer);
}
