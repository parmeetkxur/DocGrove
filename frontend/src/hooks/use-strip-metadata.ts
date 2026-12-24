"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import posthog from "posthog-js";
import {
  StripMetadataSuccessResult,
  stripMetadataWithProgress,
} from "@/lib/strip-metadata-api";
import { PressStatus } from "@/hooks/use-compress-pdf";

export function useStripMetadata() {
  const [status, setStatus] = useState<PressStatus>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isServerWaking, setIsServerWaking] = useState(false);
  const [result, setResult] = useState<StripMetadataSuccessResult | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<(() => void) | null>(null);
  const wakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimers = useCallback(() => {
    if (wakeTimerRef.current) {
      clearTimeout(wakeTimerRef.current);
      wakeTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      abortRef.current?.();
    };
  }, [clearTimers]);

  const startStrip = useCallback(
    async (file: File) => {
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
      const { promise, abort } = stripMetadataWithProgress(file, {
        onUploadProgress: (pct) => setUploadProgress(pct),
        onProcessingStart: () => setStatus("processing"),
      });

      abortRef.current = abort;

      try {
        const res = await promise;
        clearTimers();
        setIsServerWaking(false);
        setResult(res);
        posthog.capture("file_processing_completed", {
          tool: "strip-metadata",
          duration_ms: Date.now() - startedAt,
          input_size_bytes: res.originalSize,
          output_size_bytes: res.cleanedSize,
          page_count: res.pageCount,
        });
        setStatus("success");
      } catch (err) {
        clearTimers();
        setIsServerWaking(false);
        const msg =
          err instanceof Error ? err.message : "Metadata removal failed.";
        if (msg === "Metadata removal cancelled.") {
          setStatus("idle");
        } else {
          posthog.capture("file_processing_failed", {
            tool: "strip-metadata",
            duration_ms: Date.now() - startedAt,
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
    startStrip,
    cancel,
    reset,
  };
}
