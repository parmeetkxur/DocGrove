import { getApiBaseUrl, uploadWithWakeRetry } from "@/lib/api-client";

export type SplitMode = "all" | "range";

export interface SplitPdfSuccessResult {
  blob: Blob;
  originalSize: number;
  splitSize: number;
  pageCount: number;
  mode: SplitMode;
  originalName: string;
}

export function buildSplitFilename(
  originalName: string,
  mode: SplitMode
): string {
  const base = originalName.replace(/\.pdf$/i, "") || "document";
  return mode === "all" ? `${base}-pages.zip` : `${base}-split.pdf`;
}

export function splitPdfWithProgress(
  file: File,
  mode: SplitMode,
  ranges: string,
  callbacks: {
    onUploadProgress: (percent: number) => void;
    onProcessingStart: () => void;
  }
): { promise: Promise<SplitPdfSuccessResult>; abort: () => void } {
  return uploadWithWakeRetry<SplitPdfSuccessResult>({
    endpoint: `${getApiBaseUrl()}/api/split`,
    buildFormData: () => {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("mode", mode);
      if (mode === "range") {
        formData.append("ranges", ranges.trim());
      }
      return formData;
    },
    onUploadProgress: callbacks.onUploadProgress,
    onProcessingStart: callbacks.onProcessingStart,
    parseSuccess: (xhr, responseBlob) => {
      const origHeader = Number(xhr.getResponseHeader("X-Original-Size"));
      const convHeader = Number(xhr.getResponseHeader("X-Converted-Size"));
      const pagesHeader = Number(xhr.getResponseHeader("X-Page-Count"));

      return {
        blob: responseBlob,
        originalSize:
          Number.isFinite(origHeader) && origHeader > 0 ? origHeader : file.size,
        splitSize:
          Number.isFinite(convHeader) && convHeader > 0
            ? convHeader
            : responseBlob.size,
        pageCount:
          Number.isFinite(pagesHeader) && pagesHeader > 0 ? pagesHeader : 1,
        mode,
        originalName: file.name,
      };
    },
    fallbackErrorMessage: "Split failed. Please try again.",
    networkErrorMessage:
      "Could not reach the split server. Please check your connection and try again.",
    cancelMessage: "Split cancelled.",
  });
}
