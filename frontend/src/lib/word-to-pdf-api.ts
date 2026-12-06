import { ApiErrorPayload, getApiBaseUrl } from "@/lib/compress-api";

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
  const xhr = new XMLHttpRequest();

  const promise = new Promise<WordToPdfSuccessResult>((resolve, reject) => {
    const endpoint = `${getApiBaseUrl()}/api/word-to-pdf`;
    const formData = new FormData();
    formData.append("file", file);

    xhr.open("POST", endpoint, true);
    xhr.responseType = "blob";

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        const pct = Math.min(100, Math.round((event.loaded / event.total) * 100));
        callbacks.onUploadProgress(pct);
        if (pct >= 100) {
          callbacks.onProcessingStart();
        }
      }
    };

    xhr.upload.onload = () => {
      callbacks.onUploadProgress(100);
      callbacks.onProcessingStart();
    };

    xhr.onload = async () => {
      const responseBlob = xhr.response as Blob | null;

      if (xhr.status >= 200 && xhr.status < 300 && responseBlob) {
        const origHeader = Number(xhr.getResponseHeader("X-Original-Size"));
        const convHeader = Number(xhr.getResponseHeader("X-Converted-Size"));
        const pagesHeader = Number(xhr.getResponseHeader("X-Page-Count"));

        resolve({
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
        });
        return;
      }

      let message = "Conversion failed. Please try again.";
      if (responseBlob) {
        try {
          const text = await responseBlob.text();
          const parsed = JSON.parse(text) as ApiErrorPayload;
          if (parsed?.error?.message) {
            message = parsed.error.message;
          }
        } catch {
          // Keep fallback message
        }
      }
      reject(new Error(message));
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Could not reach the conversion server. Please check your connection and try again."
        )
      );
    };

    xhr.onabort = () => {
      reject(new Error("Conversion cancelled."));
    };

    xhr.send(formData);
  });

  return {
    promise,
    abort: () => xhr.abort(),
  };
}
