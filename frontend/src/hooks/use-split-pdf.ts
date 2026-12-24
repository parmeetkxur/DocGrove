"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import posthog from "posthog-js";
import {
  SplitMode,
  SplitPdfSuccessResult,
  splitPdfWithProgress,
} from "@/lib/split-api";
import { PressStatus } from "@/hooks/use-compress-pdf";

export function useSplitPdf() {
  const [status, setStatus] = useState<PressStatus>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isServerWaking, setIsServerWaking] = useState(false);
  const [result, setResult] = useState<SplitPdfSuccessResult | null>(null);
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

  const startSplit = useCallback(
    async (file: File, mode: SplitMode, ranges: string) => {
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
      const { promise, abort } = splitPdfWithProgress(file, mode, ranges, {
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
          tool: "split",
          duration_ms: Date.now() - startedAt,
          input_size_bytes: res.originalSize,
          output_size_bytes: res.splitSize,
          page_count: res.pageCount,
          split_mode: res.mode,
        });
        setStatus("success");
      } catch (err) {
        clearTimers();
        setIsServerWaking(false);
        const msg = err instanceof Error ? err.message : "Split failed.";
        if (msg === "Split cancelled.") {
          setStatus("idle");
        } else {
          posthog.capture("file_processing_failed", {
            tool: "split",
            duration_ms: Date.now() - startedAt,
            split_mode: mode,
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
    startSplit,
    cancel,
    reset,
  };
}
