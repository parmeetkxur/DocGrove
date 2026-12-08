export type CompressionLevel = "low" | "recommended" | "high";

export const MAX_FILE_SIZE_MB = 25;
export const MAX_FILE_SIZE_BYTES = MAX_FILE_SIZE_MB * 1024 * 1024;

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  return `${mb.toFixed(2)} MB`;
}

export function validatePdfFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith(".pdf")) {
    return `"${file.name}" is not a .pdf file. Please choose a PDF document.`;
  }
  if (file.type && file.type !== "application/pdf") {
    return `"${file.name}" has an unsupported file type (${file.type}). Only PDFs are allowed.`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty (0 bytes). Please choose a valid PDF.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `"${file.name}" is ${formatBytes(file.size)}, which exceeds the ${MAX_FILE_SIZE_MB} MB limit.`;
  }
  return null;
}

const DOCX_MIME =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

export function validateDocxFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith(".docx")) {
    return `"${file.name}" is not a .docx file. Please choose a Word (.docx) document.`;
  }
  if (
    file.type &&
    file.type !== DOCX_MIME &&
    file.type !== "application/octet-stream"
  ) {
    return `"${file.name}" has an unsupported file type (${file.type}). Only .docx files are allowed.`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty (0 bytes). Please choose a valid Word document.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `"${file.name}" is ${formatBytes(file.size)}, which exceeds the ${MAX_FILE_SIZE_MB} MB limit.`;
  }
  return null;
}

const IMAGE_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".bmp",
  ".tif",
  ".tiff",
  ".svg",
  ".pnm",
  ".pgm",
  ".ppm",
];

export function validateImageFile(file: File): string | null {
  const lowerName = file.name.toLowerCase();
  const hasImageExt = IMAGE_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
  const isImageMime = (file.type || "").toLowerCase().startsWith("image/");
  if (!hasImageExt && !isImageMime) {
    return `"${file.name}" is not a supported image (JPG, PNG, WebP, GIF, BMP, TIFF, SVG).`;
  }
  if (file.size === 0) {
    return `"${file.name}" is empty (0 bytes). Please choose a valid image.`;
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    return `"${file.name}" is ${formatBytes(file.size)}, which exceeds the ${MAX_FILE_SIZE_MB} MB limit.`;
  }
  return null;
}
