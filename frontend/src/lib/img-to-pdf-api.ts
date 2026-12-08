import { getApiBaseUrl, uploadWithWakeRetry } from "@/lib/api-client";

export interface ImgToPdfSuccessResult {
  blob: Blob;
  originalSize: number;
  convertedSize: number;
  pageCount: number;
  imageCount: number;
  firstFileName: string;
}

export function buildImgPdfFilename(firstFileName: string): string {
  const base = firstFileName.replace(/\.[^.]+$/, "") || "images";
  return `${base}.pdf`;
}

export function convertImagesToPdfWithProgress(
  files: File[],
  callbacks: {
    onUploadProgress: (percent: number) => void;
    onProcessingStart: () => void;
  }
): { promise: Promise<ImgToPdfSuccessResult>; abort: () => void } {
  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  const firstFileName = files[0]?.name ?? "images";

  return uploadWithWakeRetry<ImgToPdfSuccessResult>({
    endpoint: `${getApiBaseUrl()}/api/img-to-pdf`,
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
        convertedSize:
          Number.isFinite(convHeader) && convHeader > 0
            ? convHeader
            : responseBlob.size,
        pageCount:
          Number.isFinite(pagesHeader) && pagesHeader > 0
            ? pagesHeader
            : files.length,
        imageCount: files.length,
        firstFileName,
      };
    },
    fallbackErrorMessage: "Conversion failed. Please try again.",
    networkErrorMessage:
      "Could not reach the conversion server. Please check your connection and try again.",
    cancelMessage: "Conversion cancelled.",
  });
}
