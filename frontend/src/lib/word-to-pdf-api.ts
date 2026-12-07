import { getApiBaseUrl, uploadWithWakeRetry } from "@/lib/api-client";

export interface WordToPdfSuccessResult {
  blob: Blob;
  originalSize: number;
  convertedSize: number;
  pageCount: number;
  originalName: string;
}

export function buildConvertedPdfFilename(originalName: string): string {
  const base = originalName.replace(/\.docx$/i, "");
  return `${base}.pdf`;
}

export function convertWordToPdfWithProgress(
  file: File,
  callbacks: {
    onUploadProgress: (percent: number) => void;
    onProcessingStart: () => void;
  }
): { promise: Promise<WordToPdfSuccessResult>; abort: () => void } {
  return uploadWithWakeRetry<WordToPdfSuccessResult>({
    endpoint: `${getApiBaseUrl()}/api/word-to-pdf`,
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
        convertedSize:
          Number.isFinite(convHeader) && convHeader > 0
            ? convHeader
            : responseBlob.size,
        pageCount:
          Number.isFinite(pagesHeader) && pagesHeader > 0 ? pagesHeader : 1,
        originalName: file.name,
      };
    },
    fallbackErrorMessage: "Conversion failed. Please try again.",
    networkErrorMessage:
      "Could not reach the conversion server. Please check your connection and try again.",
    cancelMessage: "Conversion cancelled.",
  });
}
