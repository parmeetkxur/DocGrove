"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ImgToPdfSuccessResult,
  convertImagesToPdfWithProgress,
} from "@/lib/img-to-pdf-api";
import { PressStatus } from "@/hooks/use-compress-pdf";
import { trackEvent } from "@/lib/posthog";

export function useImgToPdf() {
  const [status, setStatus] = useState<PressStatus>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isServerWaking, setIsServerWaking] = useState(false);
  const [result, setResult] = useState<ImgToPdfSuccessResult | null>(null);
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

  const startConversion = useCallback(
    async (files: File[]) => {
      clearTimers();
      setStatus("uploading");
      setUploadProgress(0);
      setIsServerWaking(false);
      setResult(null);
      setErrorMessage(null);

      wakeTimerRef.current = setTimeout(() => {
        setIsServerWaking(true);
      }, 4000);

      trackEvent("conversion_started", {
        tool_name: "img-to-pdf",
        file_count: files.length,
        original_size_bytes: files.reduce((sum, f) => sum + f.size, 0),
      });

      const { promise, abort } = convertImagesToPdfWithProgress(files, {
        onUploadProgress: (pct) => setUploadProgress(pct),
        onProcessingStart: () => setStatus("processing"),
      });

      abortRef.current = abort;

      try {
        const res = await promise;
        clearTimers();
        setIsServerWaking(false);
        setResult(res);
        setStatus("success");
      } catch (err) {
        clearTimers();
        setIsServerWaking(false);
        const msg = err instanceof Error ? err.message : "Conversion failed.";
        if (msg === "Conversion cancelled.") {
          setStatus("idle");
        } else {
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
    startConversion,
    cancel,
    reset,
  };
}
