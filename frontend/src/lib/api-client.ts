import posthog from "posthog-js";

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

async function sleepWithAbort(ms: number, signal: AbortSignal): Promise<boolean> {
  if (signal.aborted) return false;
  return new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      resolve(false);
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

async function waitForBackendWakeup(signal: AbortSignal): Promise<boolean> {
  const healthUrl = `${getApiBaseUrl()}/api/health`;
  const maxAttempts = 8;

  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    if (signal.aborted) return false;
    try {
      const res = await fetch(healthUrl, {
        method: "GET",
        cache: "no-store",
        signal,
      });
      if (res.ok) {
        return true;
      }
    } catch {
      if (signal.aborted) return false;
    }

    if (attempt < maxAttempts - 1) {
      const ok = await sleepWithAbort(5000, signal);
      if (!ok) return false;
    }
  }
  return false;
}

// PostHog Logs: only these purpose-written lines are sent. Keep file names,
// response messages and other user content out of the attributes.
function logUpload(
  level: "info" | "warn" | "error",
  message: string,
  endpoint: string,
  attributes: Record<string, number | boolean | undefined>
) {
  if (!posthog.__loaded) return;
  posthog.logger[level](message, {
    route: endpoint.slice(endpoint.lastIndexOf("/api/")),
    ...attributes,
  });
}

export interface UploadWithWakeRetryOptions<T> {
  endpoint: string;
  buildFormData: () => FormData;
  onUploadProgress: (percent: number) => void;
  onProcessingStart: () => void;
  parseSuccess: (xhr: XMLHttpRequest, blob: Blob) => T;
  fallbackErrorMessage: string;
  networkErrorMessage: string;
  cancelMessage: string;
}

export function uploadWithWakeRetry<T>(
  options: UploadWithWakeRetryOptions<T>
): { promise: Promise<T>; abort: () => void } {
  const abortController = new AbortController();
  let activeXhr: XMLHttpRequest | null = null;
  let cancelled = false;
  let lastStatus: number | undefined;
  let retried = false;

  const sendAttempt = (allowWakeRetry: boolean): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      if (cancelled || abortController.signal.aborted) {
        reject(new Error(options.cancelMessage));
        return;
      }

      const xhr = new XMLHttpRequest();
      activeXhr = xhr;
      lastStatus = undefined;
      xhr.open("POST", options.endpoint, true);
      xhr.responseType = "blob";

      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(
            100,
            Math.round((event.loaded / event.total) * 100)
          );
          options.onUploadProgress(pct);
          if (pct >= 100) {
            options.onProcessingStart();
          }
        }
      };

      xhr.upload.onload = () => {
        options.onUploadProgress(100);
        options.onProcessingStart();
      };

      const handleTransientFailure = () => {
        if (cancelled || abortController.signal.aborted) {
          reject(new Error(options.cancelMessage));
          return;
        }
        if (!allowWakeRetry) {
          reject(new Error(options.networkErrorMessage));
          return;
        }

        retried = true;
        logUpload("warn", "backend unavailable, waiting to retry upload", options.endpoint, {
          http_status: lastStatus,
        });
        options.onProcessingStart();
        waitForBackendWakeup(abortController.signal)
          .then((awake) => {
            if (cancelled || abortController.signal.aborted) {
              reject(new Error(options.cancelMessage));
              return;
            }
            if (!awake) {
              reject(new Error(options.networkErrorMessage));
              return;
            }
            sendAttempt(false).then(resolve, reject);
          })
          .catch(() => {
            reject(new Error(options.networkErrorMessage));
          });
      };

      xhr.onload = async () => {
        lastStatus = xhr.status;
        const responseBlob = xhr.response as Blob | null;

        if (xhr.status >= 200 && xhr.status < 300 && responseBlob) {
          resolve(options.parseSuccess(xhr, responseBlob));
          return;
        }

        if (
          allowWakeRetry &&
          (xhr.status === 502 || xhr.status === 503 || xhr.status === 504)
        ) {
          handleTransientFailure();
          return;
        }

        let message = options.fallbackErrorMessage;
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

      xhr.onerror = handleTransientFailure;

      xhr.onabort = () => {
        reject(new Error(options.cancelMessage));
      };

      xhr.send(options.buildFormData());
    });

  const startedAt = Date.now();
  const promise = sendAttempt(true);
  // Observes the outcome only; the caller still receives the original promise.
  promise.then(
    () => {
      logUpload("info", "upload request completed", options.endpoint, {
        http_status: lastStatus,
        duration_ms: Date.now() - startedAt,
        retried,
      });
    },
    () => {
      if (cancelled) return;
      logUpload("error", "upload request failed", options.endpoint, {
        http_status: lastStatus,
        duration_ms: Date.now() - startedAt,
        retried,
      });
    }
  );

  return {
    promise,
    abort: () => {
      cancelled = true;
      abortController.abort();
      activeXhr?.abort();
    },
  };
}
