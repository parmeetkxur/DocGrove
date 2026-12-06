import { CompressionLevel } from "@/lib/format";

export interface CompressSuccessResult {
  blob: Blob;
  originalSize: number;
  compressedSize: number;
  originalName: string;
  engine?: string;
  alreadyOptimized?: boolean;
}

export interface ApiErrorPayload {
  error?: {
    code?: string;
    message?: string;
  };
}

export function getApiBaseUrl(): string {
  const url = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (!url) return "http://localhost:4000";
  return url.replace(/\/+$/, "");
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
  const xhr = new XMLHttpRequest();

  const promise = new Promise<CompressSuccessResult>((resolve, reject) => {
    const endpoint = `${getApiBaseUrl()}/api/compress`;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("level", level);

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
        const compHeader = Number(xhr.getResponseHeader("X-Compressed-Size"));
        const engineHeader = xhr.getResponseHeader("X-Compression-Engine") ?? undefined;
        const alreadyOptHeader =
          xhr.getResponseHeader("X-Already-Optimized") === "true";

        resolve({
          blob: responseBlob,
          originalSize: Number.isFinite(origHeader) && origHeader > 0 ? origHeader : file.size,
          compressedSize:
            Number.isFinite(compHeader) && compHeader > 0 ? compHeader : responseBlob.size,
          originalName: file.name,
          engine: engineHeader,
          alreadyOptimized: alreadyOptHeader,
        });
        return;
      }

      let message = "Compression failed. Please try again.";
      if (responseBlob) {
        try {
          const text = await responseBlob.text();
          const parsed = JSON.parse(text) as ApiErrorPayload;
          if (parsed?.error?.message) {
            message = parsed.error.message;
          }
        } catch {
          // Keep fallback message if response isn't JSON
        }
      }
      reject(new Error(message));
    };

    xhr.onerror = () => {
      reject(
        new Error(
          "Could not reach the compression server. Please check your connection and try again."
        )
      );
    };

    xhr.onabort = () => {
      reject(new Error("Compression cancelled."));
    };

    xhr.send(formData);
  });

  return {
    promise,
    abort: () => xhr.abort(),
  };
}
