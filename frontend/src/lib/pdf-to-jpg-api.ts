import { getApiBaseUrl, uploadWithWakeRetry } from "@/lib/api-client";

export interface PdfToJpgSuccessResult {
  blob: Blob;
  originalSize: number;
  convertedSize: number;
  pageCount: number;
  originalName: string;
}

export function buildJpgZipFilename(originalName: string): string {
  const base = originalName.replace(/\.pdf$/i, "") || "document";
  return `${base}-jpg.zip`;
}

export function convertPdfToJpgWithProgress(
  file: File,
  callbacks: {
    onUploadProgress: (percent: number) => void;
    onProcessingStart: () => void;
  }
): { promise: Promise<PdfToJpgSuccessResult>; abort: () => void } {
  return uploadWithWakeRetry<PdfToJpgSuccessResult>({
    endpoint: `${getApiBaseUrl()}/api/pdf-to-jpg`,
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
