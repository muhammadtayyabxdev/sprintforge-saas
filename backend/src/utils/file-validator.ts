import { BadRequestException } from "../utils/appError";

const ALLOWED_EXTENSION_FALLBACK = new Set([".txt", ".csv", ".md"]);

function startsWithBytes(buffer: Buffer, signature: number[], offset = 0): boolean {
  if (buffer.length < offset + signature.length) return false;
  for (let i = 0; i < signature.length; i += 1) {
    if (buffer[offset + i] !== signature[i]) return false;
  }
  return true;
}

function isProbablyUtf8Text(buffer: Buffer): boolean {
  const sampleLen = Math.min(buffer.length, 4096);
  for (let i = 0; i < sampleLen; i += 1) {
    const byte = buffer[i];
    if (byte === 0) return false;
  }
  return true;
}

export function sanitizeOriginalFilename(filename: string): string {
  const baseName = filename.split(/[/\\]/).pop() || "attachment";
  const cleaned = baseName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120);
  return cleaned || "attachment";
}

export function validateAttachmentBuffer(
  buffer: Buffer,
  originalName: string
): { mimeType: string; safeExt: string; sanitizedName: string } {
  if (!buffer || buffer.length === 0) {
    throw new BadRequestException("Uploaded file is empty.");
  }

  const sanitizedName = sanitizeOriginalFilename(originalName);

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) {
    return { mimeType: "image/png", safeExt: "png", sanitizedName };
  }

  // JPEG: FF D8 FF
  if (startsWithBytes(buffer, [0xff, 0xd8, 0xff])) {
    return { mimeType: "image/jpeg", safeExt: "jpg", sanitizedName };
  }

  // GIF: 47 49 46 38
  if (startsWithBytes(buffer, [0x47, 0x49, 0x46, 0x38])) {
    return { mimeType: "image/gif", safeExt: "gif", sanitizedName };
  }

  // WEBP: RIFF....WEBP
  if (
    startsWithBytes(buffer, [0x52, 0x49, 0x46, 0x46]) &&
    startsWithBytes(buffer, [0x57, 0x45, 0x42, 0x50], 8)
  ) {
    return { mimeType: "image/webp", safeExt: "webp", sanitizedName };
  }

  // PDF: %PDF-
  if (startsWithBytes(buffer, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    return { mimeType: "application/pdf", safeExt: "pdf", sanitizedName };
  }

  // ZIP / DOCX / XLSX: PK\x03\x04
  if (startsWithBytes(buffer, [0x50, 0x4b, 0x03, 0x04])) {
    const lower = sanitizedName.toLowerCase();
    if (lower.endsWith(".docx")) {
      return {
        mimeType:
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        safeExt: "docx",
        sanitizedName,
      };
    }
    if (lower.endsWith(".xlsx")) {
      return {
        mimeType:
          "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        safeExt: "xlsx",
        sanitizedName,
      };
    }
    return { mimeType: "application/zip", safeExt: "zip", sanitizedName };
  }

  // Plain text / CSV / Markdown (strictly extension + non-binary check)
  const dotIdx = sanitizedName.lastIndexOf(".");
  const ext = dotIdx >= 0 ? sanitizedName.slice(dotIdx).toLowerCase() : "";
  if (ALLOWED_EXTENSION_FALLBACK.has(ext) && isProbablyUtf8Text(buffer)) {
    const mimeByExt: Record<string, string> = {
      ".txt": "text/plain",
      ".csv": "text/csv",
      ".md": "text/markdown",
    };
    return {
      mimeType: mimeByExt[ext] || "text/plain",
      safeExt: ext.slice(1),
      sanitizedName,
    };
  }

  throw new BadRequestException(
    "Unsupported or unsafe file type. Allowed formats: PNG, JPG, GIF, WEBP, PDF, DOCX, XLSX, ZIP, TXT, CSV, MD."
  );
}
