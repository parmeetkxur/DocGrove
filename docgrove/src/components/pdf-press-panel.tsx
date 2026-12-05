"use client";

import React, { useCallback, useState } from "react";
import { useDropzone, type FileRejection } from "react-dropzone";
import {
  FileText,
  Upload,
  X,
  AlertTriangle,
  Check,
  Loader2,
  RotateCcw,
  Download,
  ArrowRight,
} from "lucide-react";
import { PixelPaperStack, PixelRobotPress } from "@/components/pixel-art";
import { Button } from "@/components/ui/button";
import { useCompressPdf } from "@/hooks/use-compress-pdf";
import { buildCompressedFilename } from "@/lib/compress-api";
import {
  CompressionLevel,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
  formatBytes,
  validatePdfFile,
} from "@/lib/format";

const LEVELS: ReadonlyArray<{
  id: CompressionLevel;
  label: string;
  desc: string;
}> = [
  { id: "low", label: "Low", desc: "Best quality" },
  { id: "recommended", label: "Recommended", desc: "Balanced" },
  { id: "high", label: "High", desc: "Smallest file" },
];

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function PixelCrate({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      width="72"
      height="60"
      viewBox="0 0 24 20"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="mx-auto transition-transform duration-150"
    >
      <g
        style={{
          transform: isOpen ? "translate(-1px, -3px) rotate(-8deg)" : "none",
          transformOrigin: "4px 6px",
          transition: "transform 150ms steps(2)",
        }}
      >
        <rect x="2" y="3" width="20" height="3" fill="#C0403B" />
        <rect x="2" y="2" width="20" height="1" fill="#12302B" />
        <rect x="2" y="6" width="20" height="1" fill="#12302B" />
        <rect x="1" y="3" width="1" height="3" fill="#12302B" />
        <rect x="22" y="3" width="1" height="3" fill="#12302B" />
        <rect x="10" y="4" width="4" height="1" fill="#F6F3E7" />
      </g>
      <rect x="3" y="8" width="18" height="10" fill="#D9A760" />
      <rect x="3" y="8" width="18" height="1" fill="#12302B" />
      <rect x="3" y="18" width="18" height="1" fill="#12302B" />
      <rect x="2" y="8" width="1" height="10" fill="#12302B" />
      <rect x="21" y="8" width="1" height="10" fill="#12302B" />
      <rect x="5" y="11" width="14" height="1" fill="#B58242" />
      <rect x="5" y="14" width="14" height="1" fill="#B58242" />
      <rect x="9" y="9" width="6" height="8" fill="#E7BD7D" />
      <rect x="11" y="11" width="2" height="4" fill="#12302B" />
    </svg>
  );
}

export function PdfPressPanel() {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [level, setLevel] = useState<CompressionLevel>("recommended");
  const [validationError, setValidationError] = useState<string | null>(null);

  const {
    status,
    uploadProgress,
    isServerWaking,
    result,
    errorMessage,
    startCompression,
    cancel,
    reset,
  } = useCompressPdf();

  const isBusy = status === "uploading" || status === "processing";

  const onDrop = useCallback(
    (acceptedFiles: File[], rejections: FileRejection[]) => {
      setValidationError(null);
      reset();

      if (rejections.length > 0) {
        const first = rejections[0];
        if (
          rejections.length > 1 ||
          first.errors.some((e) => e.code === "too-many-files")
        ) {
          setValidationError("Please upload one PDF file at a time.");
          return;
        }
        const err = validatePdfFile(first.file);
        setValidationError(
          err ||
            first.errors[0]?.message ||
            "Unsupported file. Please choose a PDF up to 50 MB."
        );
        return;
      }

      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];
      const err = validatePdfFile(file);
      if (err) {
        setValidationError(err);
        setSelectedFile(null);
        return;
      }

      setSelectedFile(file);
    },
    [reset]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: { "application/pdf": [".pdf"] },
    maxFiles: 1,
    maxSize: MAX_FILE_SIZE_BYTES,
    multiple: false,
    disabled: isBusy,
    noClick: Boolean(selectedFile) || isBusy,
  });

  const handleRemove = () => {
    setSelectedFile(null);
    setValidationError(null);
    reset();
  };

  const handleCompress = () => {
    if (!selectedFile || isBusy) return;
    setValidationError(null);
    void startCompression(selectedFile, level);
  };

  return (
    <section
      id="compress"
      aria-label="PDF Compression Press"
      className="relative z-10 mx-auto -mt-4 w-full max-w-3xl px-4 pb-8 sm:px-6"
    >
      <div className="pixel-box-lg bg-cream p-5 sm:p-7">
        {/* Uploading / Processing State */}
        {isBusy ? (
          <div className="pixel-box bg-sage/40 p-6 text-center sm:p-8">
            <div className="mx-auto mb-3 flex justify-center">
              <PixelRobotPress isWorking={true} />
            </div>

            <p className="font-pixel text-2xl font-bold text-ink">
              {status === "uploading"
                ? `Uploading to the press... ${uploadProgress}%`
                : "Compressing with Ghostscript..."}
            </p>
            <p className="mt-1 text-xs text-ink/80">
              {selectedFile?.name} ({formatBytes(selectedFile?.size ?? 0)})
            </p>

            {/* Progress Bar */}
            <div className="mx-auto mt-4 h-6 w-full max-w-md border-[3px] border-ink bg-cream p-0.5">
              {status === "uploading" ? (
                <div
                  className="h-full bg-pine transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              ) : (
                <div className="flex h-full items-center justify-center gap-2 bg-coral/25 text-xs font-bold text-ink">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  <span>Crunching streams &amp; images...</span>
                </div>
              )}
            </div>

            {isServerWaking && (
              <p className="mt-3 inline-block border-2 border-ink bg-cream px-3 py-1 text-xs font-bold text-ink">
                Server may be waking up from sleep — hang tight...
              </p>
            )}

            <div className="mt-5">
              <Button type="button" variant="outline" size="sm" onClick={cancel}>
                Cancel
              </Button>
            </div>
          </div>
        ) : status === "success" && result ? (
          (() => {
            const isSmaller = result.compressedSize < result.originalSize;
            const savedBytes = Math.max(
              0,
              result.originalSize - result.compressedSize
            );
            const rawPercent =
              result.originalSize > 0 && isSmaller
                ? (savedBytes / result.originalSize) * 100
                : 0;
            const savedLabel =
              rawPercent >= 1
                ? `${Math.round(rawPercent)}% smaller`
                : isSmaller
                  ? "< 1% smaller"
                  : "No size reduction";

            return (
              <div className="pixel-box bg-sage/35 p-5 sm:p-7">
                <div className="text-center">
                  <span
                    className={`inline-block border-2 border-ink px-3 py-0.5 text-xs font-bold uppercase tracking-wider ${
                      isSmaller ? "bg-pine text-white" : "bg-cream text-ink"
                    }`}
                  >
                    {isSmaller ? "Press Complete" : "Already Optimized"}
                  </span>
                  <h2 className="mt-2 font-pixel text-3xl font-bold text-ink">
                    {isSmaller
                      ? `Saved ${savedLabel}!`
                      : "Could Not Shrink Further"}
                  </h2>
                  <p className="mt-1 truncate text-xs text-ink/75">
                    {result.originalName}
                  </p>
                </div>

                {/* Before / After Pixel Paper Stacks */}
                <div className="mt-6 grid items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="pixel-box flex flex-col items-center bg-cream p-4 text-center">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-ink/70">
                      Before
                    </span>
                    <PixelPaperStack variant="tall" className="my-2" />
                    <p className="font-pixel text-xl font-bold text-ink">
                      {formatBytes(result.originalSize)}
                    </p>
                  </div>

                  <div className="flex flex-col items-center justify-center gap-1.5">
                    <ArrowRight
                      className="h-6 w-6 rotate-90 text-ink sm:rotate-0"
                      aria-hidden="true"
                    />
                    <span
                      className={`border-2 border-ink px-2.5 py-0.5 text-xs font-bold ${
                        isSmaller
                          ? "bg-pine text-white"
                          : "bg-coral/20 text-ink"
                      }`}
                    >
                      {isSmaller
                        ? `-${formatBytes(savedBytes)}`
                        : savedLabel}
                    </span>
                  </div>

                  <div className="pixel-box flex flex-col items-center bg-cream p-4 text-center">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-ink/70">
                      After
                    </span>
                    <PixelPaperStack
                      variant={isSmaller ? "compact" : "tall"}
                      className="my-2"
                    />
                    <p className="font-pixel text-xl font-bold text-ink">
                      {formatBytes(result.compressedSize)}
                    </p>
                  </div>
                </div>

                {!isSmaller && (
                  <p className="mt-4 border-[3px] border-ink bg-cream px-4 py-3 text-center text-xs font-bold text-ink sm:text-sm">
                    This PDF is already tightly packed — Ghostscript output (
                    {formatBytes(result.compressedSize)}) was not smaller than
                    your original ({formatBytes(result.originalSize)}). We
                    recommend keeping your original file.
                  </p>
                )}

                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                  {isSmaller ? (
                    <Button
                      type="button"
                      variant="secondary"
                      size="lg"
                      onClick={() =>
                        triggerBlobDownload(
                          result.blob,
                          buildCompressedFilename(result.originalName)
                        )
                      }
                      className="font-pixel text-xl"
                    >
                      <Download className="h-5 w-5" aria-hidden="true" />
                      Download Compressed PDF
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      variant="default"
                      size="lg"
                      onClick={() =>
                        triggerBlobDownload(
                          selectedFile ?? result.blob,
                          result.originalName
                        )
                      }
                      className="font-pixel text-xl"
                    >
                      <Download className="h-5 w-5" aria-hidden="true" />
                      Download Original PDF
                    </Button>
                  )}

                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={handleRemove}
                  >
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                    Compress another
                  </Button>
                </div>
              </div>
            );
          })()
        ) : (
          /* Idle / Drag-over / File Selected / Error View */
          <>
            {!selectedFile ? (
              <div
                {...getRootProps()}
                className={`cursor-pointer border-[3px] border-dashed border-ink p-6 text-center transition-colors sm:p-8 ${
                  isDragActive
                    ? "bg-pine/20"
                    : validationError
                      ? "bg-coral/15"
                      : "bg-sage/45 hover:bg-sage/65"
                }`}
              >
                <input {...getInputProps()} aria-label="Upload PDF file" />
                <PixelCrate isOpen={isDragActive} />

                <p className="mt-3 font-pixel text-2xl font-bold text-ink">
                  {isDragActive
                    ? "Drop it right into the crate!"
                    : "Drop your PDF into the press crate"}
                </p>
                <p className="mt-1 text-xs text-ink/80 sm:text-sm">
                  1 PDF file up to {MAX_FILE_SIZE_MB} MB · Drag &amp; drop or browse
                </p>

                <div className="mt-4">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      open();
                    }}
                  >
                    <Upload className="h-4 w-4" aria-hidden="true" />
                    Choose PDF
                  </Button>
                </div>
              </div>
            ) : (
              <div className="pixel-box bg-sage/40 p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center border-[3px] border-ink bg-cream shadow-[3px_3px_0_0_#12302B]">
                      <FileText
                        className="h-5 w-5 text-coral-dark"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-ink">
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-ink/75">
                        {formatBytes(selectedFile.size)} · Ready for the press
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemove}
                    aria-label={`Remove ${selectedFile.name}`}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              </div>
            )}

            {(validationError || (status === "error" && errorMessage)) && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 border-[3px] border-ink bg-coral/20 px-4 py-3 text-xs font-bold text-ink sm:text-sm"
              >
                <AlertTriangle
                  className="mt-0.5 h-4 w-4 shrink-0 text-coral-dark"
                  aria-hidden="true"
                />
                <span>{validationError || errorMessage}</span>
              </div>
            )}

            <div className="mt-5">
              <p
                id="compression-level-label"
                className="mb-2 text-xs font-bold uppercase tracking-wider text-ink"
              >
                Compression Level
              </p>
              <div
                role="radiogroup"
                aria-labelledby="compression-level-label"
                className="grid gap-3 sm:grid-cols-3"
              >
                {LEVELS.map((lvl) => {
                  const selected = level === lvl.id;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setLevel(lvl.id)}
                      className={`pixel-btn cursor-pointer px-3.5 py-3 text-left ${
                        selected
                          ? "bg-pine text-white"
                          : "bg-cream text-ink hover:bg-sage/60"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-pixel text-lg font-bold">
                          {lvl.label}
                        </span>
                        {selected && (
                          <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                        )}
                      </div>
                      <div
                        className={`text-xs ${
                          selected ? "text-cream/90" : "text-ink/75"
                        }`}
                      >
                        {lvl.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6 flex flex-col items-center gap-4 sm:flex-row">
              <div className="hidden shrink-0 sm:block">
                <PixelRobotPress />
              </div>
              <Button
                type="button"
                size="lg"
                disabled={!selectedFile}
                onClick={handleCompress}
                className="w-full font-pixel text-xl"
              >
                Compress PDF
              </Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
