"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import posthog from "posthog-js";
import {
  CompressSuccessResult,
  compressPdfWithProgress,
  getApiBaseUrl,
} from "@/lib/compress-api";
import { CompressionLevel } from "@/lib/format";

export type PressStatus =
  | "idle"
  | "uploading"
  | "processing"
  | "success"
  | "error";

export function useCompressPdf() {
  const [status, setStatus] = useState<PressStatus>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isServerWaking, setIsServerWaking] = useState(false);
  const [result, setResult] = useState<CompressSuccessResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<(() => void) | null>(null);
  const wakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (wakeTimerRef.current) {
      clearTimeout(wakeTimerRef.current);
      wakeTimerRef.current = null;
    }
  }, []);

  // Gentle warmup ping on mount so Render free tier wakes up before user clicks Compress
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${getApiBaseUrl()}/api/health`, { signal: controller.signal }).catch(
      () => {
        // Ignore warmup failures; actual compress request handles connectivity errors
      }
    );
    return () => controller.abort();
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      abortRef.current?.();
    };
  }, [clearTimers]);

  const startCompression = useCallback(
    async (file: File, level: CompressionLevel) => {
      clearTimers();
      setStatus("uploading");
      setUploadProgress(0);
      setIsServerWaking(false);
      setResult(null);
      setErrorMessage(null);

      wakeTimerRef.current = setTimeout(() => {
        setIsServerWaking(true);
      }, 4000);

      const startedAt = Date.now();
      const { promise, abort } = compressPdfWithProgress(file, level, {
        onUploadProgress: (pct) => {
          setUploadProgress(pct);
        },
        onProcessingStart: () => {
          setStatus("processing");
        },
      });

      abortRef.current = abort;

      try {
        const res = await promise;
        clearTimers();
        setIsServerWaking(false);
        setResult(res);
        posthog.capture("file_processing_completed", {
          tool: "compress",
          duration_ms: Date.now() - startedAt,
          input_size_bytes: res.originalSize,
          output_size_bytes: res.compressedSize,
          compression_level: level,
          engine: res.engine,
          already_optimized: res.alreadyOptimized ?? false,
        });
        setStatus("success");
      } catch (err) {
        clearTimers();
        setIsServerWaking(false);
        const msg = err instanceof Error ? err.message : "Compression failed.";
        if (msg === "Compression cancelled.") {
          setStatus("idle");
        } else {
          posthog.capture("file_processing_failed", {
            tool: "compress",
            duration_ms: Date.now() - startedAt,
            compression_level: level,
          });
          setErrorMessage(msg);
          setStatus("error");
        }
      } finally {
        abortRef.current = null;
      }
    },
    [clearTimers]
  );

  const cancel = useCallback(() => {
    clearTimers();
    abortRef.current?.();
    abortRef.current = null;
    setIsServerWaking(false);
    setStatus("idle");
    setUploadProgress(0);
  }, [clearTimers]);

  const reset = useCallback(() => {
    clearTimers();
    abortRef.current?.();
    abortRef.current = null;
    setStatus("idle");
    setUploadProgress(0);
    setIsServerWaking(false);
    setResult(null);
    setErrorMessage(null);
  }, [clearTimers]);

  return {
    status,
    uploadProgress,
    isServerWaking,
    result,
    errorMessage,
    startCompression,
    cancel,
    reset,
  };
}
