import { CompressionLevel } from "@/lib/format";
import {
  ApiErrorPayload,
  getApiBaseUrl,
  uploadWithWakeRetry,
} from "@/lib/api-client";

export type { ApiErrorPayload };
export { getApiBaseUrl };

export interface CompressSuccessResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  originalName: string;
  engine?: string;
  alreadyOptimized?: boolean;
}

export function buildCompressedFilename(originalName: string): string {
  const base = originalName.replace(/\.pdf$/i, "");
  return `${base}-compressed.pdf`;
}

export function compressPdfWithProgress(
  file: File,
  level: CompressionLevel,
  callbacks: {
    onUploadProgress: (percent: number) => void;
    onProcessingStart: () => void;
  }
): { promise: Promise<CompressSuccessResult>; abort: () => void } {
  return uploadWithWakeRetry<CompressSuccessResult>({
    endpoint: `${getApiBaseUrl()}/api/compress`,
    buildFormData: () => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("level", level);
      return formData;
    },
    onUploadProgress: callbacks.onUploadProgress,
    onProcessingStart: callbacks.onProcessingStart,
    parseSuccess: (xhr, responseBlob) => {
      const origHeader = Number(xhr.getResponseHeader("X-Original-Size"));
      const compHeader = Number(xhr.getResponseHeader("X-Compressed-Size"));
      const engineHeader =
        xhr.getResponseHeader("X-Compression-Engine") ?? undefined;
      const alreadyOptHeader =
        xhr.getResponseHeader("X-Already-Optimized") === "true";

      return {
        blob: responseBlob,
        originalSize:
          Number.isFinite(origHeader) && origHeader > 0 ? origHeader : file.size,
        compressedSize:
          Number.isFinite(compHeader) && compHeader > 0
            ? compHeader
            : responseBlob.size,
        originalName: file.name,
        engine: engineHeader,
        alreadyOptimized: alreadyOptHeader,
      };
    },
    fallbackErrorMessage: "Compression failed. Please try again.",
    networkErrorMessage:
      "Could not reach the compression server. Please check your connection and try again.",
    cancelMessage: "Compression cancelled.",
  });
}
