import { getApiBaseUrl, uploadWithWakeRetry } from "@/lib/api-client";

export interface StripMetadataSuccessResult {
  blob: Blob;
  originalSize: number;
  cleanedSize: number;
  pageCount: number;
  originalName: string;
}

export function buildCleanedPdfFilename(originalName: string): string {
  const base = originalName.replace(/\.pdf$/i, "") || "document";
  return `${base}-clean.pdf`;
}

export function stripMetadataWithProgress(
  file: File,
  callbacks: {
    onUploadProgress: (percent: number) => void;
    onProcessingStart: () => void;
  }
): { promise: Promise<StripMetadataSuccessResult>; abort: () => void } {
  return uploadWithWakeRetry<StripMetadataSuccessResult>({
    endpoint: `${getApiBaseUrl()}/api/strip-metadata`,
    buildFormData: () => {
      const formData = new FormData();
      formData.append("file", file);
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
        cleanedSize:
          Number.isFinite(convHeader) && convHeader > 0
            ? convHeader
            : responseBlob.size,
        pageCount:
          Number.isFinite(pagesHeader) && pagesHeader > 0 ? pagesHeader : 1,
        originalName: file.name,
      };
    },
    fallbackErrorMessage: "Metadata removal failed. Please try again.",
    networkErrorMessage:
      "Could not reach the metadata cleaner server. Please check your connection and try again.",
    cancelMessage: "Metadata removal cancelled.",
  });
}
