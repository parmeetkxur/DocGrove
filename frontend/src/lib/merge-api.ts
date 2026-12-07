import { getApiBaseUrl, uploadWithWakeRetry } from "@/lib/api-client";

export interface MergePdfSuccessResult {
  blob: Blob;
  originalSize: number;
  mergedSize: number;
  pageCount: number;
  fileCount: number;
  firstFileName: string;
}

export function buildMergedPdfFilename(firstFileName: string): string {
  const base = firstFileName.replace(/\.pdf$/i, "") || "document";
  return `${base}-merged.pdf`;
}

export function mergePdfsWithProgress(
  files: File[],
  callbacks: {
    onUploadProgress: (percent: number) => void;
    onProcessingStart: () => void;
  }
): { promise: Promise<MergePdfSuccessResult>; abort: () => void } {
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  const firstFileName = files[0]?.name ?? "document.pdf";

  return uploadWithWakeRetry<MergePdfSuccessResult>({
    endpoint: `${getApiBaseUrl()}/api/merge`,
    buildFormData: () => {
      const formData = new FormData();
      for (const file of files) {
        formData.append("files", file);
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
          Number.isFinite(origHeader) && origHeader > 0
            ? origHeader
            : totalBytes,
        mergedSize:
          Number.isFinite(convHeader) && convHeader > 0
            ? convHeader
            : responseBlob.size,
        pageCount:
          Number.isFinite(pagesHeader) && pagesHeader > 0 ? pagesHeader : 1,
        fileCount: files.length,
        firstFileName,
      };
    },
    fallbackErrorMessage: "Merge failed. Please try again.",
    networkErrorMessage:
      "Could not reach the merge server. Please check your connection and try again.",
    cancelMessage: "Merge cancelled.",
  });
}
