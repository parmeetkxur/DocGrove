"use client";

import React, { useCallback, useEffect, useState } from "react";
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
  ArrowUp,
  ArrowDown,
  Plus,
} from "lucide-react";
import posthog from "posthog-js";
import {
  PixelDocStack,
  PixelPaperStack,
  PixelRobotPress,
  PixelSingleSheet,
  PixelSproutStar,
} from "@/components/pixel-art";
import { Button } from "@/components/ui/button";
import { useCompressPdf } from "@/hooks/use-compress-pdf";
import { usePdfToWord } from "@/hooks/use-pdf-to-word";
import { useWordToPdf } from "@/hooks/use-word-to-pdf";
import { useMergePdf } from "@/hooks/use-merge-pdf";
import { useSplitPdf } from "@/hooks/use-split-pdf";
import { usePdfToJpg } from "@/hooks/use-pdf-to-jpg";
import { useImgToPdf } from "@/hooks/use-img-to-pdf";
import { useStripMetadata } from "@/hooks/use-strip-metadata";
import { buildCompressedFilename } from "@/lib/compress-api";
import { buildWordFilename } from "@/lib/pdf-to-word-api";
import { buildConvertedPdfFilename } from "@/lib/word-to-pdf-api";
import { buildMergedPdfFilename } from "@/lib/merge-api";
import { SplitMode, buildSplitFilename } from "@/lib/split-api";
import { buildJpgZipFilename } from "@/lib/pdf-to-jpg-api";
import { buildImgPdfFilename } from "@/lib/img-to-pdf-api";
import { buildCleanedPdfFilename } from "@/lib/strip-metadata-api";
import { ActiveTool, useActiveTool } from "@/components/tool-context";
import {
  CompressionLevel,
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
  formatBytes,
  validateDocxFile,
  validateImageFile,
  validatePdfFile,
} from "@/lib/format";

const LEVELS: ReadonlyArray<{
  id: CompressionLevel;
  label: string;
  desc: string;
  subdesc: string;
  badge: string;
  accentClass: string;
  selectedClass: string;
  icon: "low" | "recommended" | "high";
}> = [
  {
    id: "low",
    label: "Low",
    desc: "Lossless",
    subdesc: "Best quality",
    badge: "Original",
    accentClass: "border-pine/70 hover:bg-pine/10",
    selectedClass: "bg-pine text-white border-ink",
    icon: "low",
  },
  {
    id: "recommended",
    label: "Recommended",
    desc: "Balanced · 175 DPI",
    subdesc: "Good visual quality",
    badge: "Popular",
    accentClass: "border-amber hover:bg-amber-soft/45",
    selectedClass: "bg-amber text-[#10181A] border-ink",
    icon: "recommended",
  },
  {
    id: "high",
    label: "High",
    desc: "Smallest file",
    subdesc: "Lower image quality",
    badge: "Compact",
    accentClass: "border-coral-dark/70 hover:bg-coral/10",
    selectedClass: "bg-coral-dark text-white border-ink",
    icon: "high",
  },
];

const PROGRESS_BLOCKS = 12;

function triggerBlobDownload(
  blob: Blob,
  filename: string,
  tool: ActiveTool,
  isOriginalFile = false
) {
  posthog.capture("output_downloaded", {
    tool,
    size_bytes: blob.size,
    is_original_file: isOriginalFile,
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

type CrateMode = "idle" | "open" | "intake" | "juggle" | "eject";
type CrateVariant = ActiveTool;

function PixelCrate({
  mode = "idle",
  size = "md",
  variant = "compress",
}: {
  mode?: CrateMode;
  size?: "sm" | "md" | "lg";
  variant?: CrateVariant;
}) {
  const width = size === "lg" ? 132 : size === "sm" ? 84 : 108;
  const height = size === "lg" ? 110 : size === "sm" ? 70 : 90;
  const isOpen = mode === "open";
  const showFlyingDoc = mode === "intake" || mode === "eject";
  const isBlueDoc =
    (variant === "pdf-to-word" && mode === "eject") ||
    (variant === "word-to-pdf" && mode === "intake");

  const lidClass =
    mode === "intake"
      ? "animate-lid-intake"
      : mode === "eject"
        ? "animate-lid-eject"
        : "";

  return (
    <div
      className={`relative mx-auto flex items-center justify-center ${
        mode === "juggle" ? "animate-crate-juggle" : ""
      }`}
      style={{ width, height }}
    >
      {/* Tool badge during juggling for non-compress tools */}
      {mode === "juggle" && variant !== "compress" && (
        <span className="pointer-events-none absolute -top-2 z-20 border-2 border-ink bg-amber-soft px-2 py-0.5 font-mono text-[10px] font-bold text-ink shadow-[2px_2px_0_0_#12302B]">
          {variant === "pdf-to-word"
            ? "PDF → DOCX"
            : variant === "word-to-pdf"
              ? "DOCX → PDF"
              : variant === "merge"
                ? "PDF + PDF"
                : variant === "split"
                  ? "PDF ✂ PAGES"
                  : variant === "pdf-to-jpg"
                    ? "PDF → JPG"
                    : variant === "img-to-pdf"
                      ? "IMG → PDF"
                      : "META ✂ CLEAN"}
        </span>
      )}

      {/* Flying pixel document for intake / eject */}
      {showFlyingDoc && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1 right-3 z-20 ${
            mode === "intake" ? "animate-doc-throw-in" : "animate-doc-throw-out"
          }`}
        >
          <svg
            width="34"
            height="40"
            viewBox="0 0 12 14"
            shapeRendering="crispEdges"
          >
            <rect x="1" y="0" width="8" height="1" fill="#12302B" />
            <rect x="0" y="1" width="1" height="12" fill="#12302B" />
            <rect x="11" y="3" width="1" height="10" fill="#12302B" />
            <rect x="1" y="13" width="10" height="1" fill="#12302B" />
            <rect x="9" y="1" width="2" height="2" fill="#12302B" />
            <rect x="1" y="1" width="8" height="12" fill="#F6F3E7" />
            <rect x="9" y="3" width="2" height="10" fill="#F6F3E7" />
            <rect
              x="3"
              y="4"
              width="6"
              height="1"
              fill={isBlueDoc ? "#2B579A" : "#C0403B"}
            />
            <rect x="3" y="6" width="6" height="1" fill="#12302B" />
            <rect x="3" y="8" width="5" height="1" fill="#12302B" />
            <rect
              x="3"
              y="10"
              width="4"
              height="1"
              fill={isBlueDoc ? "#2B579A" : "#5F8F76"}
            />
          </svg>
        </div>
      )}

      <svg
        width={width}
        height={height}
        viewBox="0 0 28 24"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="overflow-visible"
      >
        {/* Crate interior shadow when lid opens */}
        <rect x="5" y="10" width="18" height="2" fill="#12302B" />

        {/* Crate Body */}
        <rect x="4" y="11" width="20" height="11" fill="#D9A760" />
        <rect x="4" y="10" width="20" height="1" fill="#12302B" />
        <rect x="4" y="22" width="20" height="1" fill="#12302B" />
        <rect x="3" y="11" width="1" height="11" fill="#12302B" />
        <rect x="24" y="11" width="1" height="11" fill="#12302B" />
        {/* Wood slats & latch */}
        <rect x="6" y="14" width="16" height="1" fill="#B58242" />
        <rect x="6" y="18" width="16" height="1" fill="#B58242" />
        <rect x="11" y="12" width="6" height="9" fill="#E7BD7D" />
        <rect x="13" y="14" width="2" height="5" fill="#12302B" />

        {/* Crate Lid ("box head") */}
        <g
          className={lidClass}
          style={
            isOpen
              ? {
                  transform: "translate(-6px, -5px) rotate(-24deg)",
                  transformOrigin: "4px 10px",
                  transition: "transform 150ms steps(2)",
                }
              : mode === "idle"
                ? {
                    transform: "none",
                    transformOrigin: "4px 10px",
                    transition: "transform 150ms steps(2)",
                  }
                : undefined
          }
        >
          <rect x="3" y="5" width="22" height="4" fill="#C0403B" />
          <rect x="3" y="4" width="22" height="1" fill="#12302B" />
          <rect x="3" y="9" width="22" height="1" fill="#12302B" />
          <rect x="2" y="5" width="1" height="4" fill="#12302B" />
          <rect x="25" y="5" width="1" height="4" fill="#12302B" />
          <rect x="11" y="6" width="6" height="1" fill="#F6F3E7" />
        </g>
      </svg>
    </div>
  );
}

export function PdfPressPanel() {
  const { activeTool } = useActiveTool();
  return <PdfPressPanelInner key={activeTool} activeTool={activeTool} />;
}

function PdfPressPanelInner({
  activeTool,
}: {
  activeTool: ActiveTool;
}) {
  const isPdfToWord = activeTool === "pdf-to-word";
  const isWordToPdf = activeTool === "word-to-pdf";
  const isMerge = activeTool === "merge";
  const isSplit = activeTool === "split";
  const isPdfToJpg = activeTool === "pdf-to-jpg";
  const isImgToPdf = activeTool === "img-to-pdf";
  const isStripMetadata = activeTool === "strip-metadata";
  const isMultiQueueTool = isMerge || isImgToPdf;
  const isConverterTool =
    isPdfToWord ||
    isWordToPdf ||
    isMerge ||
    isSplit ||
    isPdfToJpg ||
    isImgToPdf ||
    isStripMetadata;

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mergeFiles, setMergeFiles] = useState<File[]>([]);
  const [level, setLevel] = useState<CompressionLevel>("recommended");
  const [splitMode, setSplitMode] = useState<SplitMode>("all");
  const [splitRanges, setSplitRanges] = useState<string>("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [intakeDone, setIntakeDone] = useState(false);

  const compressHook = useCompressPdf();
  const pdfToWordHook = usePdfToWord();
  const wordToPdfHook = useWordToPdf();
  const mergeHook = useMergePdf();
  const splitHook = useSplitPdf();
  const pdfToJpgHook = usePdfToJpg();
  const imgToPdfHook = useImgToPdf();
  const stripMetadataHook = useStripMetadata();

  const activeHook = isPdfToWord
    ? pdfToWordHook
    : isWordToPdf
      ? wordToPdfHook
      : isMerge
        ? mergeHook
        : isSplit
          ? splitHook
          : isPdfToJpg
            ? pdfToJpgHook
            : isImgToPdf
              ? imgToPdfHook
              : isStripMetadata
                ? stripMetadataHook
                : compressHook;

  const status = activeHook.status;
  const uploadProgress = activeHook.uploadProgress;
  const isServerWaking = activeHook.isServerWaking;
  const errorMessage = activeHook.errorMessage;
  const result = compressHook.result;
  const wordResult = pdfToWordHook.result;
  const convertedPdfResult = wordToPdfHook.result;
  const mergeResult = mergeHook.result;
  const splitResult = splitHook.result;
  const jpgResult = pdfToJpgHook.result;
  const imgPdfResult = imgToPdfHook.result;
  const stripResult = stripMetadataHook.result;

  const isBusy = status === "uploading" || status === "processing";

  const resetAll = useCallback(() => {
    setSelectedFile(null);
    setMergeFiles([]);
    setValidationError(null);
    compressHook.reset();
    pdfToWordHook.reset();
    wordToPdfHook.reset();
    mergeHook.reset();
    splitHook.reset();
    pdfToJpgHook.reset();
    imgToPdfHook.reset();
    stripMetadataHook.reset();
  }, [
    compressHook,
    imgToPdfHook,
    mergeHook,
    pdfToJpgHook,
    pdfToWordHook,
    splitHook,
    stripMetadataHook,
    wordToPdfHook,
  ]);

  useEffect(() => {
    if (!isBusy) return;
    const timer = setTimeout(() => {
      setIntakeDone(true);
    }, 950);
    return () => clearTimeout(timer);
  }, [isBusy]);

  const validateSelectedFile = useCallback(
    (file: File) => (isWordToPdf ? validateDocxFile(file) : validatePdfFile(file)),
    [isWordToPdf]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[], rejections: FileRejection[]) => {
      setValidationError(null);
      compressHook.reset();
      pdfToWordHook.reset();
      wordToPdfHook.reset();
      mergeHook.reset();
      splitHook.reset();
      pdfToJpgHook.reset();
      imgToPdfHook.reset();
      stripMetadataHook.reset();

      if (isMultiQueueTool) {
        if (rejections.length > 0) {
          const first = rejections[0];
          const err = isImgToPdf
            ? validateImageFile(first.file)
            : validatePdfFile(first.file);
          posthog.capture("file_rejected", {
            tool: activeTool,
            reason: first.errors[0]?.code ?? "validation_failed",
            rejected_count: rejections.length,
          });
          setValidationError(
            err ||
              first.errors[0]?.message ||
              (isImgToPdf
                ? `Please choose up to 20 images (max ${MAX_FILE_SIZE_MB} MB each).`
                : `Please choose up to 20 PDF files (max ${MAX_FILE_SIZE_MB} MB each).`)
          );
          return;
        }
        if (acceptedFiles.length === 0) return;
        const valid: File[] = [];
        for (const f of acceptedFiles) {
          const err = isImgToPdf ? validateImageFile(f) : validatePdfFile(f);
          if (err) {
            posthog.capture("file_rejected", {
              tool: activeTool,
              reason: "validation_failed",
              rejected_count: 1,
            });
            setValidationError(err);
            return;
          }
          valid.push(f);
        }
        posthog.capture("files_selected", {
          tool: activeTool,
          file_count: valid.length,
          total_size_bytes: valid.reduce((sum, f) => sum + f.size, 0),
        });
        setMergeFiles((prev) => [...prev, ...valid].slice(0, 20));
        return;
      }

      if (rejections.length > 0) {
        const first = rejections[0];
        posthog.capture("file_rejected", {
          tool: activeTool,
          reason: first.errors[0]?.code ?? "validation_failed",
          rejected_count: rejections.length,
        });
        if (
          rejections.length > 1 ||
          first.errors.some((e) => e.code === "too-many-files")
        ) {
          setValidationError(
            isWordToPdf
              ? "Please upload one .docx file at a time."
              : "Please upload one PDF file at a time."
          );
          return;
        }
        const err = validateSelectedFile(first.file);
        setValidationError(
          err ||
            first.errors[0]?.message ||
            (isWordToPdf
              ? `Unsupported file. Please choose a .docx up to ${MAX_FILE_SIZE_MB} MB.`
              : `Unsupported file. Please choose a PDF up to ${MAX_FILE_SIZE_MB} MB.`)
        );
        return;
      }

      if (acceptedFiles.length === 0) return;

      const file = acceptedFiles[0];
      const err = validateSelectedFile(file);
      if (err) {
        posthog.capture("file_rejected", {
          tool: activeTool,
          reason: "validation_failed",
          rejected_count: 1,
        });
        setValidationError(err);
        setSelectedFile(null);
        return;
      }

      posthog.capture("files_selected", {
        tool: activeTool,
        file_count: 1,
        total_size_bytes: file.size,
      });
      setSelectedFile(file);
    },
    [
      activeTool,
      compressHook,
      imgToPdfHook,
      isImgToPdf,
      isMultiQueueTool,
      isWordToPdf,
      mergeHook,
      pdfToJpgHook,
      pdfToWordHook,
      splitHook,
      stripMetadataHook,
      validateSelectedFile,
      wordToPdfHook,
    ]
  );

  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    accept: isWordToPdf
      ? {
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document":
            [".docx"],
        }
      : isImgToPdf
        ? {
            "image/*": [
              ".jpg",
              ".jpeg",
              ".png",
              ".webp",
              ".gif",
              ".bmp",
              ".tif",
              ".tiff",
              ".svg",
            ],
          }
        : { "application/pdf": [".pdf"] },
    maxFiles: isMultiQueueTool ? 20 : 1,
    maxSize: MAX_FILE_SIZE_BYTES,
    multiple: isMultiQueueTool,
    disabled: isBusy,
    noClick: isMultiQueueTool
      ? mergeFiles.length > 0 || isBusy
      : Boolean(selectedFile) || isBusy,
  });

  const handleRemove = () => {
    resetAll();
  };

  const moveMergeFile = (idx: number, delta: -1 | 1) => {
    setMergeFiles((prev) => {
      const target = idx + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      [next[idx], next[target]] = [next[target], next[idx]];
      return next;
    });
  };

  const removeMergeFile = (idx: number) => {
    setMergeFiles((prev) => prev.filter((_, i) => i !== idx));
  };

  const captureProcessingStarted = (files: File[]) => {
    posthog.capture("file_processing_started", {
      tool: activeTool,
      file_count: files.length,
      total_size_bytes: files.reduce((sum, f) => sum + f.size, 0),
      ...(activeTool === "compress" && { compression_level: level }),
      ...(isSplit && { split_mode: splitMode }),
    });
  };

  const handlePrimaryAction = () => {
    if (isBusy) return;
    setValidationError(null);
    if (isMerge) {
      if (mergeFiles.length < 2) {
        setValidationError("Please add at least 2 PDF files to merge.");
        return;
      }
      setIntakeDone(false);
      captureProcessingStarted(mergeFiles);
      void mergeHook.startMerge(mergeFiles);
      return;
    }
    if (isImgToPdf) {
      if (mergeFiles.length < 1) {
        setValidationError("Please add at least 1 image file.");
        return;
      }
      setIntakeDone(false);
      captureProcessingStarted(mergeFiles);
      void imgToPdfHook.startConversion(mergeFiles);
      return;
    }
    if (!selectedFile) return;
    if (isSplit && splitMode === "range" && !splitRanges.trim()) {
      setValidationError("Please enter page numbers or ranges (e.g. 1-3, 5).");
      return;
    }
    setIntakeDone(false);
    captureProcessingStarted([selectedFile]);
    if (isPdfToWord) {
      void pdfToWordHook.startConversion(selectedFile);
    } else if (isWordToPdf) {
      void wordToPdfHook.startConversion(selectedFile);
    } else if (isSplit) {
      void splitHook.startSplit(selectedFile, splitMode, splitRanges);
    } else if (isPdfToJpg) {
      void pdfToJpgHook.startConversion(selectedFile);
    } else if (isStripMetadata) {
      void stripMetadataHook.startStrip(selectedFile);
    } else {
      void compressHook.startCompression(selectedFile, level);
    }
  };

  const handleCancel = () => {
    posthog.capture("file_processing_cancelled", {
      tool: activeTool,
      stage: status,
      upload_progress: uploadProgress,
    });
    activeHook.cancel();
  };

  return (
    <section
      id="compress"
      aria-label="PDF Compression Press"
      data-drag-active={isDragActive ? "true" : "false"}
      className="relative z-10 w-full scroll-mt-[67px]"
    >
      <div className="pixel-box-lg paper-grain flex min-h-[350px] flex-col justify-center p-4 sm:min-h-[320px] sm:p-6">
        {/* Uploading / Processing State: Crate Intake -> Juggle */}
        {isBusy ? (
          <div className="pixel-box flex flex-1 flex-col justify-center bg-sage/40 p-5 text-center sm:p-6">
            <div className="mx-auto mb-3 flex justify-center">
              <PixelCrate
                mode={intakeDone ? "juggle" : "intake"}
                size="lg"
                variant={activeTool}
              />
            </div>

            <p className="font-pixel text-2xl font-bold text-ink">
              {!intakeDone
                ? isMerge
                  ? "Tossing PDFs into the binder..."
                  : isImgToPdf
                    ? "Tossing images into the press..."
                    : isSplit
                      ? "Tossing PDF into the splitter..."
                      : isConverterTool
                        ? isWordToPdf
                          ? "Tossing Word doc into the converter..."
                          : "Tossing PDF into the converter..."
                        : "Tossing PDF into the crate..."
                : status === "uploading"
                  ? `Uploading... ${uploadProgress}%`
                  : isMerge
                    ? "Merging PDFs into one file..."
                    : isImgToPdf
                      ? "Converting images to PDF..."
                      : isSplit
                        ? "Splitting PDF pages..."
                        : isPdfToWord
                          ? "Converting PDF to Word (.docx)..."
                          : isWordToPdf
                            ? "Converting Word (.docx) to PDF..."
                            : isPdfToJpg
                              ? "Rendering PDF pages to JPG..."
                              : isStripMetadata
                                ? "Stripping hidden PDF metadata..."
                                : "Compressing with PyMuPDF + Ghostscript..."}
            </p>
            <p className="mt-1 text-xs text-ink/80">
              {isMultiQueueTool
                ? `${mergeFiles.length} ${isImgToPdf ? "image" : "PDF"} file${mergeFiles.length === 1 ? "" : "s"} (${formatBytes(
                    mergeFiles.reduce((sum, f) => sum + f.size, 0)
                  )})`
                : `${selectedFile?.name} (${formatBytes(selectedFile?.size ?? 0)})`}
            </p>

            {/* Retro Stepped Pixel Progress Bar */}
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={status === "uploading" ? uploadProgress : undefined}
              className="mx-auto mt-4 w-full max-w-md border-[3px] border-ink bg-cream p-1 shadow-[3px_3px_0_0_#12302B]"
            >
              {status === "uploading" ? (
                <div className="grid grid-cols-12 gap-1">
                  {Array.from({ length: PROGRESS_BLOCKS }).map((_, idx) => {
                    const threshold = ((idx + 1) / PROGRESS_BLOCKS) * 100;
                    const filled = uploadProgress >= threshold - 4;
                    return (
                      <div
                        key={idx}
                        className={`h-4 border border-ink/30 transition-colors duration-100 ${
                          filled ? "bg-pine" : "bg-sage/40"
                        }`}
                      />
                    );
                  })}
                </div>
              ) : (
                <div className="relative h-5 overflow-hidden bg-sage/40">
                  <div className="animate-stepped-sweep absolute inset-y-0 w-1/3 bg-amber border-x-2 border-ink" />
                  <div className="relative z-10 flex h-full items-center justify-center gap-1.5 text-[11px] font-bold text-ink">
                    <Loader2
                      className="h-3.5 w-3.5 animate-spin"
                      aria-hidden="true"
                    />
                    <span>
                      {isMerge
                        ? "Combining pages, fonts & bookmarks..."
                        : isImgToPdf
                          ? "Sizing & packaging images into PDF pages..."
                          : isSplit
                            ? "Extracting & packaging pages cleanly..."
                            : isPdfToWord
                              ? "Rebuilding paragraphs, tables & images..."
                              : isWordToPdf
                                ? "Paginating headings, tables & styles..."
                                : isPdfToJpg
                                  ? "Packaging crisp 150 DPI JPEGs..."
                                  : isStripMetadata
                                    ? "Removing author, XMP & hidden tags..."
                                    : "Crunching streams & images..."}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {isServerWaking && (
              <p className="mt-3 inline-block border-2 border-ink bg-amber-soft px-3 py-1 text-xs font-bold text-ink">
                Server may be waking up from sleep — hang tight...
              </p>
            )}

            <div className="mt-5">
              <Button type="button" variant="outline" size="sm" onClick={handleCancel}>
                Cancel
              </Button>
            </div>
          </div>
        ) : isStripMetadata && status === "success" && stripResult ? (
          <div className="animate-receipt-slide mx-auto w-full max-w-2xl">
            <div className="border-[3px] border-ink bg-cream shadow-[6px_6px_0_0_#12302B] paper-grain">
              <div
                aria-hidden="true"
                className="h-2 w-full border-b-2 border-dashed border-ink/40 pixel-receipt-teeth"
              />
              <div className="p-3 sm:p-3.5">
                <div className="mb-0.5 flex justify-center">
                  <PixelCrate mode="eject" size="sm" variant="strip-metadata" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-1.5">
                  <h2 className="font-pixel text-lg font-bold text-ink sm:text-xl">
                    Clean PDF Ready
                  </h2>
                  <span className="border-[3px] border-ink bg-pine px-2.5 py-0.5 font-pixel text-sm font-bold text-white shadow-[3px_3px_0_0_#12302B]">
                    METADATA STRIPPED
                  </span>
                </div>

                <p className="mt-1 truncate text-[11px] font-bold text-ink/80">
                  FILE: {buildCleanedPdfFilename(stripResult.originalName)} ·{" "}
                  {stripResult.pageCount}{" "}
                  {stripResult.pageCount === 1 ? "page" : "pages"}
                </p>

                <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Original PDF
                    </span>
                    <PixelPaperStack variant="tall" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(stripResult.originalSize)}
                    </p>
                  </div>

                  <ArrowRight
                    className="mx-auto h-4 w-4 rotate-90 text-ink sm:rotate-0"
                    aria-hidden="true"
                  />

                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Cleaned PDF
                    </span>
                    <PixelPaperStack variant="compact" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(stripResult.cleanedSize)}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-col items-center justify-center gap-3 border-t-2 border-dashed border-ink/30 pt-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={() =>
                      triggerBlobDownload(
                        stripResult.blob,
                        buildCleanedPdfFilename(stripResult.originalName),
                        activeTool
                      )
                    }
                    className="w-full font-pixel text-base sm:w-auto"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download Clean PDF
                  </Button>

                  <button
                    type="button"
                    onClick={handleRemove}
                    className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-bold text-ink/80 underline-offset-4 hover:text-coral-dark hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Clean Another
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : isImgToPdf && status === "success" && imgPdfResult ? (
          <div className="animate-receipt-slide mx-auto w-full max-w-2xl">
            <div className="border-[3px] border-ink bg-cream shadow-[6px_6px_0_0_#12302B] paper-grain">
              <div
                aria-hidden="true"
                className="h-2 w-full border-b-2 border-dashed border-ink/40 pixel-receipt-teeth"
              />
              <div className="p-3 sm:p-3.5">
                <div className="mb-0.5 flex justify-center">
                  <PixelCrate mode="eject" size="sm" variant="img-to-pdf" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-1.5">
                  <h2 className="font-pixel text-lg font-bold text-ink sm:text-xl">
                    PDF Ready from Images
                  </h2>
                  <span className="border-[3px] border-ink bg-pine px-2.5 py-0.5 font-pixel text-sm font-bold text-white shadow-[3px_3px_0_0_#12302B]">
                    {imgPdfResult.imageCount} IMAGE
                    {imgPdfResult.imageCount === 1 ? "" : "S"}
                  </span>
                </div>

                <p className="mt-1 truncate text-[11px] font-bold text-ink/80">
                  FILE: {buildImgPdfFilename(imgPdfResult.firstFileName)} ·{" "}
                  {imgPdfResult.pageCount}{" "}
                  {imgPdfResult.pageCount === 1 ? "page" : "pages"}
                </p>

                <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Original Images ({imgPdfResult.imageCount})
                    </span>
                    <PixelPaperStack variant="tall" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(imgPdfResult.originalSize)}
                    </p>
                  </div>

                  <ArrowRight
                    className="mx-auto h-4 w-4 rotate-90 text-ink sm:rotate-0"
                    aria-hidden="true"
                  />

                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Converted PDF
                    </span>
                    <PixelPaperStack variant="compact" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(imgPdfResult.convertedSize)}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-col items-center justify-center gap-3 border-t-2 border-dashed border-ink/30 pt-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={() =>
                      triggerBlobDownload(
                        imgPdfResult.blob,
                        buildImgPdfFilename(imgPdfResult.firstFileName),
                        activeTool
                      )
                    }
                    className="w-full font-pixel text-base sm:w-auto"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download PDF
                  </Button>

                  <button
                    type="button"
                    onClick={handleRemove}
                    className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-bold text-ink/80 underline-offset-4 hover:text-coral-dark hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Convert More
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : isPdfToJpg && status === "success" && jpgResult ? (
          <div className="animate-receipt-slide mx-auto w-full max-w-2xl">
            <div className="border-[3px] border-ink bg-cream shadow-[6px_6px_0_0_#12302B] paper-grain">
              <div
                aria-hidden="true"
                className="h-2 w-full border-b-2 border-dashed border-ink/40 pixel-receipt-teeth"
              />
              <div className="p-3 sm:p-3.5">
                <div className="mb-0.5 flex justify-center">
                  <PixelCrate mode="eject" size="sm" variant="pdf-to-jpg" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-1.5">
                  <h2 className="font-pixel text-lg font-bold text-ink sm:text-xl">
                    JPG Images Ready
                  </h2>
                  <span className="border-[3px] border-ink bg-pine px-2.5 py-0.5 font-pixel text-sm font-bold text-white shadow-[3px_3px_0_0_#12302B]">
                    {jpgResult.pageCount} JPG{jpgResult.pageCount === 1 ? "" : "S"}
                  </span>
                </div>

                <p className="mt-1 truncate text-[11px] font-bold text-ink/80">
                  FILE: {buildJpgZipFilename(jpgResult.originalName)} ·{" "}
                  {jpgResult.pageCount}{" "}
                  {jpgResult.pageCount === 1 ? "page" : "pages"}
                </p>

                <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Original PDF
                    </span>
                    <PixelPaperStack variant="tall" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(jpgResult.originalSize)}
                    </p>
                  </div>

                  <ArrowRight
                    className="mx-auto h-4 w-4 rotate-90 text-ink sm:rotate-0"
                    aria-hidden="true"
                  />

                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      JPG Archive (.zip)
                    </span>
                    <PixelPaperStack variant="compact" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(jpgResult.convertedSize)}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-col items-center justify-center gap-3 border-t-2 border-dashed border-ink/30 pt-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={() =>
                      triggerBlobDownload(
                        jpgResult.blob,
                        buildJpgZipFilename(jpgResult.originalName),
                        activeTool
                      )
                    }
                    className="w-full font-pixel text-base sm:w-auto"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download JPGs (.zip)
                  </Button>

                  <button
                    type="button"
                    onClick={handleRemove}
                    className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-bold text-ink/80 underline-offset-4 hover:text-coral-dark hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Convert Another
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : isSplit && status === "success" && splitResult ? (
          <div className="animate-receipt-slide mx-auto w-full max-w-2xl">
            <div className="border-[3px] border-ink bg-cream shadow-[6px_6px_0_0_#12302B] paper-grain">
              <div
                aria-hidden="true"
                className="h-2 w-full border-b-2 border-dashed border-ink/40 pixel-receipt-teeth"
              />
              <div className="p-3 sm:p-3.5">
                <div className="mb-0.5 flex justify-center">
                  <PixelCrate mode="eject" size="sm" variant="split" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-1.5">
                  <h2 className="font-pixel text-lg font-bold text-ink sm:text-xl">
                    Split Output Ready
                  </h2>
                  <span className="border-[3px] border-ink bg-pine px-2.5 py-0.5 font-pixel text-sm font-bold text-white shadow-[3px_3px_0_0_#12302B]">
                    {splitResult.mode === "all" ? "ALL PAGES ZIP" : "PAGES EXTRACTED"}
                  </span>
                </div>

                <p className="mt-1 truncate text-[11px] font-bold text-ink/80">
                  FILE: {buildSplitFilename(splitResult.originalName, splitResult.mode)}{" "}
                  · {splitResult.pageCount}{" "}
                  {splitResult.pageCount === 1 ? "page" : "pages"}
                </p>

                <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Original PDF
                    </span>
                    <PixelPaperStack variant="tall" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(splitResult.originalSize)}
                    </p>
                  </div>

                  <ArrowRight
                    className="mx-auto h-4 w-4 rotate-90 text-ink sm:rotate-0"
                    aria-hidden="true"
                  />

                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      {splitResult.mode === "all" ? "Split ZIP" : "Extracted PDF"}
                    </span>
                    <PixelPaperStack variant="compact" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(splitResult.splitSize)}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-col items-center justify-center gap-3 border-t-2 border-dashed border-ink/30 pt-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={() =>
                      triggerBlobDownload(
                        splitResult.blob,
                        buildSplitFilename(
                          splitResult.originalName,
                          splitResult.mode
                        ),
                        activeTool
                      )
                    }
                    className="w-full font-pixel text-base sm:w-auto"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    {splitResult.mode === "all"
                      ? "Download Split ZIP"
                      : "Download Split PDF"}
                  </Button>

                  <button
                    type="button"
                    onClick={handleRemove}
                    className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-bold text-ink/80 underline-offset-4 hover:text-coral-dark hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Split Another
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : isMerge && status === "success" && mergeResult ? (
          <div className="animate-receipt-slide mx-auto w-full max-w-2xl">
            <div className="border-[3px] border-ink bg-cream shadow-[6px_6px_0_0_#12302B] paper-grain">
              <div
                aria-hidden="true"
                className="h-2 w-full border-b-2 border-dashed border-ink/40 pixel-receipt-teeth"
              />
              <div className="p-3 sm:p-3.5">
                <div className="mb-0.5 flex justify-center">
                  <PixelCrate mode="eject" size="sm" variant="merge" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-1.5">
                  <h2 className="font-pixel text-lg font-bold text-ink sm:text-xl">
                    Merged PDF Ready
                  </h2>
                  <span className="border-[3px] border-ink bg-pine px-2.5 py-0.5 font-pixel text-sm font-bold text-white shadow-[3px_3px_0_0_#12302B]">
                    {mergeResult.fileCount} FILES MERGED
                  </span>
                </div>

                <p className="mt-1 truncate text-[11px] font-bold text-ink/80">
                  FILE: {buildMergedPdfFilename(mergeResult.firstFileName)} ·{" "}
                  {mergeResult.pageCount}{" "}
                  {mergeResult.pageCount === 1 ? "page" : "pages"}
                </p>

                <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Total Input ({mergeResult.fileCount} PDFs)
                    </span>
                    <PixelPaperStack variant="tall" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(mergeResult.originalSize)}
                    </p>
                  </div>

                  <ArrowRight
                    className="mx-auto h-4 w-4 rotate-90 text-ink sm:rotate-0"
                    aria-hidden="true"
                  />

                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Merged PDF
                    </span>
                    <PixelPaperStack variant="compact" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(mergeResult.mergedSize)}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-col items-center justify-center gap-3 border-t-2 border-dashed border-ink/30 pt-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={() =>
                      triggerBlobDownload(
                        mergeResult.blob,
                        buildMergedPdfFilename(mergeResult.firstFileName),
                        activeTool
                      )
                    }
                    className="w-full font-pixel text-base sm:w-auto"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download Merged PDF
                  </Button>

                  <button
                    type="button"
                    onClick={handleRemove}
                    className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-bold text-ink/80 underline-offset-4 hover:text-coral-dark hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Merge Another
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : isWordToPdf && status === "success" && convertedPdfResult ? (
          <div className="animate-receipt-slide mx-auto w-full max-w-2xl">
            <div className="border-[3px] border-ink bg-cream shadow-[6px_6px_0_0_#12302B] paper-grain">
              <div
                aria-hidden="true"
                className="h-2 w-full border-b-2 border-dashed border-ink/40 pixel-receipt-teeth"
              />
              <div className="p-3 sm:p-3.5">
                <div className="mb-0.5 flex justify-center">
                  <PixelCrate mode="eject" size="sm" variant="word-to-pdf" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-1.5">
                  <h2 className="font-pixel text-lg font-bold text-ink sm:text-xl">
                    PDF Document Ready
                  </h2>
                  <span className="border-[3px] border-ink bg-pine px-2.5 py-0.5 font-pixel text-sm font-bold text-white shadow-[3px_3px_0_0_#12302B]">
                    PDF READY
                  </span>
                </div>

                <p className="mt-1 truncate text-[11px] font-bold text-ink/80">
                  FILE: {buildConvertedPdfFilename(convertedPdfResult.originalName)}{" "}
                  · {convertedPdfResult.pageCount}{" "}
                  {convertedPdfResult.pageCount === 1 ? "page" : "pages"}
                </p>

                <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Original Word
                    </span>
                    <PixelPaperStack variant="tall" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(convertedPdfResult.originalSize)}
                    </p>
                  </div>

                  <ArrowRight
                    className="mx-auto h-4 w-4 rotate-90 text-ink sm:rotate-0"
                    aria-hidden="true"
                  />

                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Converted PDF
                    </span>
                    <PixelPaperStack variant="compact" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(convertedPdfResult.convertedSize)}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-col items-center justify-center gap-3 border-t-2 border-dashed border-ink/30 pt-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={() =>
                      triggerBlobDownload(
                        convertedPdfResult.blob,
                        buildConvertedPdfFilename(convertedPdfResult.originalName),
                        activeTool
                      )
                    }
                    className="w-full font-pixel text-base sm:w-auto"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download PDF
                  </Button>

                  <button
                    type="button"
                    onClick={handleRemove}
                    className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-bold text-ink/80 underline-offset-4 hover:text-coral-dark hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Convert Another
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : isPdfToWord && status === "success" && wordResult ? (
          <div className="animate-receipt-slide mx-auto w-full max-w-2xl">
            <div className="border-[3px] border-ink bg-cream shadow-[6px_6px_0_0_#12302B] paper-grain">
              <div
                aria-hidden="true"
                className="h-2 w-full border-b-2 border-dashed border-ink/40 pixel-receipt-teeth"
              />
              <div className="p-3 sm:p-3.5">
                <div className="mb-0.5 flex justify-center">
                  <PixelCrate mode="eject" size="sm" variant="pdf-to-word" />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-1.5">
                  <h2 className="font-pixel text-lg font-bold text-ink sm:text-xl">
                    Word Document Ready
                  </h2>
                  <span className="border-[3px] border-ink bg-pine px-2.5 py-0.5 font-pixel text-sm font-bold text-white shadow-[3px_3px_0_0_#12302B]">
                    DOCX READY
                  </span>
                </div>

                <p className="mt-1 truncate text-[11px] font-bold text-ink/80">
                  FILE: {buildWordFilename(wordResult.originalName)} ·{" "}
                  {wordResult.pageCount}{" "}
                  {wordResult.pageCount === 1 ? "page" : "pages"}
                </p>

                <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Original PDF
                    </span>
                    <PixelPaperStack variant="tall" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(wordResult.originalSize)}
                    </p>
                  </div>

                  <ArrowRight
                    className="mx-auto h-4 w-4 rotate-90 text-ink sm:rotate-0"
                    aria-hidden="true"
                  />

                  <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                      Word (.docx)
                    </span>
                    <PixelPaperStack variant="compact" className="my-0.5 h-8 w-8" />
                    <p className="font-pixel text-base font-bold text-ink">
                      {formatBytes(wordResult.convertedSize)}
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 flex flex-col items-center justify-center gap-3 border-t-2 border-dashed border-ink/30 pt-2 sm:flex-row sm:justify-between">
                  <Button
                    type="button"
                    variant="default"
                    size="default"
                    onClick={() =>
                      triggerBlobDownload(
                        wordResult.blob,
                        buildWordFilename(wordResult.originalName),
                        activeTool
                      )
                    }
                    className="w-full font-pixel text-base sm:w-auto"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    Download Word (.docx)
                  </Button>

                  <button
                    type="button"
                    onClick={handleRemove}
                    className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-bold text-ink/80 underline-offset-4 hover:text-coral-dark hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Convert Another
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : !isConverterTool && status === "success" && result ? (
          (() => {
            const isSmaller =
              !result.alreadyOptimized &&
              result.compressedSize < result.originalSize;
            const engineLabel =
              result.engine === "ghostscript"
                ? "Ghostscript"
                : result.engine === "pymupdf"
                  ? "PyMuPDF"
                  : "Optimization engine";
            const savedBytes = Math.max(
              0,
              result.originalSize - result.compressedSize
            );
            const rawPercent =
              result.originalSize > 0 && isSmaller
                ? (savedBytes / result.originalSize) * 100
                : 0;
            const savedBadgeText =
              rawPercent >= 1
                ? `-${Math.round(rawPercent)}% LIGHTER`
                : isSmaller
                  ? "<1% LIGHTER"
                  : "ALREADY OPTIMIZED";

            return (
              <div className="animate-receipt-slide mx-auto w-full max-w-2xl">
                {/* Printed Receipt Result Card with serrated pixel edges */}
                <div className="border-[3px] border-ink bg-cream shadow-[6px_6px_0_0_#12302B] paper-grain">
                  <div
                    aria-hidden="true"
                    className="h-2 w-full border-b-2 border-dashed border-ink/40 pixel-receipt-teeth"
                  />

                  <div className="p-3 sm:p-3.5">
                    {/* Crate ejecting the compressed PDF */}
                    <div className="mb-0.5 flex justify-center">
                      <PixelCrate mode="eject" size="sm" />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-dashed border-ink/30 pb-1.5">
                      <h2 className="font-pixel text-lg font-bold text-ink sm:text-xl">
                        {isSmaller
                          ? "Ready for Dispatch"
                          : "Could Not Shrink Further"}
                      </h2>
                      <span
                        className={`border-[3px] border-ink px-2.5 py-0.5 font-pixel text-sm font-bold shadow-[3px_3px_0_0_#12302B] ${
                          isSmaller
                            ? "bg-pine text-white"
                            : "bg-amber-soft text-ink"
                        }`}
                      >
                        {savedBadgeText}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-[11px] font-bold text-ink/80">
                      FILE: {result.originalName}
                    </p>

                    {/* Before / After Pixel Paper Stacks */}
                    <div className="mt-2 grid items-center gap-2 sm:grid-cols-[1fr_auto_1fr]">
                      <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                          Original Size
                        </span>
                        <PixelPaperStack variant="tall" className="my-0.5 h-8 w-8" />
                        <p className="font-pixel text-base font-bold text-ink">
                          {formatBytes(result.originalSize)}
                        </p>
                      </div>

                      <div className="flex flex-col items-center justify-center gap-1">
                        <ArrowRight
                          className="h-4 w-4 rotate-90 text-ink sm:rotate-0"
                          aria-hidden="true"
                        />
                        {isSmaller && (
                          <span className="border-2 border-ink bg-amber-soft px-2 py-0.5 text-[10px] font-bold text-ink">
                            -{formatBytes(savedBytes)}
                          </span>
                        )}
                      </div>

                      <div className="pixel-box flex flex-col items-center bg-sage/25 px-2.5 py-1.5 text-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-ink/70">
                          Compressed Size
                        </span>
                        <PixelPaperStack
                          variant={isSmaller ? "compact" : "tall"}
                          className="my-0.5 h-8 w-8"
                        />
                        <p className="font-pixel text-base font-bold text-ink">
                          {formatBytes(result.compressedSize)}
                        </p>
                      </div>
                    </div>

                    {!isSmaller && (
                      <p className="mt-2 border-[3px] border-ink bg-amber-soft/70 px-3 py-1.5 text-center text-[11px] font-bold text-ink">
                        This PDF is already tightly packed — {engineLabel} output (
                        {formatBytes(result.compressedSize)}) could not shrink
                        your original ({formatBytes(result.originalSize)}). We
                        recommend keeping your original file.
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-col items-center justify-center gap-3 border-t-2 border-dashed border-ink/30 pt-2 sm:flex-row sm:justify-between">
                      {isSmaller ? (
                        <Button
                          type="button"
                          variant="default"
                          size="default"
                          onClick={() =>
                            triggerBlobDownload(
                              result.blob,
                              buildCompressedFilename(result.originalName),
                              activeTool
                            )
                          }
                          className="w-full font-pixel text-base sm:w-auto"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                          Download Compressed PDF
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="default"
                          size="default"
                          onClick={() =>
                            triggerBlobDownload(
                              selectedFile ?? result.blob,
                              result.originalName,
                              activeTool,
                              true
                            )
                          }
                          className="w-full font-pixel text-base sm:w-auto"
                        >
                          <Download className="h-4 w-4" aria-hidden="true" />
                          Download Original PDF
                        </Button>
                      )}

                      <button
                        type="button"
                        onClick={handleRemove}
                        className="inline-flex cursor-pointer items-center gap-1.5 px-2 py-1 text-xs font-bold text-ink/80 underline-offset-4 hover:text-coral-dark hover:underline"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Compress Another
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()
        ) : (
          /* Idle / Drag-over / File Selected / Error View */
          <>
            {!(isMultiQueueTool ? mergeFiles.length > 0 : selectedFile) ? (
              <div
                {...getRootProps()}
                className={`relative cursor-pointer border-[4px] px-5 py-10 text-center transition-colors sm:p-8 shadow-[inset_0_0_0_3px_rgba(18,48,43,0.12)] ${
                  isDragActive
                    ? "border-amber bg-amber-soft/45"
                    : validationError
                      ? "border-coral-dark bg-coral/15"
                      : "border-ink bg-sage/45 hover:bg-sage/65"
                }`}
              >
                {/* Pixel Wooden Press Crate Corner Brackets */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1.5 left-1.5 h-3 w-3 border-t-[3px] border-l-[3px] ${
                    isDragActive ? "border-amber" : "border-ink"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1.5 right-1.5 h-3 w-3 border-t-[3px] border-r-[3px] ${
                    isDragActive ? "border-amber" : "border-ink"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-1.5 left-1.5 h-3 w-3 border-b-[3px] border-l-[3px] ${
                    isDragActive ? "border-amber" : "border-ink"
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-1.5 right-1.5 h-3 w-3 border-b-[3px] border-r-[3px] ${
                    isDragActive ? "border-amber" : "border-ink"
                  }`}
                />

                <input
                  {...getInputProps()}
                  aria-label={
                    isWordToPdf
                      ? "Upload Word file"
                      : isImgToPdf
                        ? "Upload images to convert to PDF"
                        : isMerge
                          ? "Upload PDF files to merge"
                          : "Upload PDF file"
                  }
                />
                <PixelCrate mode={isDragActive ? "open" : "idle"} size="md" />

                <p className="mt-2 font-pixel text-lg font-bold text-ink sm:text-2xl">
                  {isDragActive
                    ? "Drop it right into the press bed!"
                    : isImgToPdf
                      ? "Drop images to convert to PDF"
                      : isMerge
                        ? "Drop PDFs to merge in order"
                        : isSplit
                          ? "Drop your PDF to split pages"
                          : isPdfToJpg
                            ? "Drop your PDF to export JPGs"
                            : isPdfToWord
                              ? "Drop your PDF to convert to Word"
                              : isWordToPdf
                                ? "Drop your Word (.docx) to convert"
                                : isStripMetadata
                                ? "Drop your PDF to strip metadata"
                                : "Drop your PDF into the press crate"}
                </p>
                <p className="mt-1 text-[11px] text-ink/80 sm:text-sm">
                  {isImgToPdf
                    ? `1 to 20 images (JPG, PNG, WebP, GIF, BMP, TIFF, SVG) · Up to ${MAX_FILE_SIZE_MB} MB each`
                    : isMerge
                      ? `2 to 20 PDF files up to ${MAX_FILE_SIZE_MB} MB each · Drag & drop or browse`
                      : isWordToPdf
                        ? `1 .docx file up to ${MAX_FILE_SIZE_MB} MB · Drag & drop or browse`
                        : `1 PDF file up to ${MAX_FILE_SIZE_MB} MB · Drag & drop or browse`}
                </p>

                <div className="mt-3.5">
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
                    {isImgToPdf
                      ? "Choose Images"
                      : isMerge
                        ? "Choose PDFs"
                        : isWordToPdf
                          ? "Choose Word File"
                          : "Choose PDF"}
                  </Button>
                </div>
              </div>
            ) : isMultiQueueTool ? (
              <div className="pixel-box bg-sage/40 p-4 sm:p-5">
                <input
                  {...getInputProps()}
                  aria-label={
                    isImgToPdf
                      ? "Add more images to convert"
                      : "Add more PDFs to merge"
                  }
                />
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-bold uppercase tracking-wider text-ink">
                    {mergeFiles.length}{" "}
                    {isImgToPdf
                      ? `image${mergeFiles.length === 1 ? "" : "s"} queued · Page Order`
                      : `PDF${mergeFiles.length === 1 ? "" : "s"} queued · Merge Order`}
                  </p>
                  <div className="flex items-center gap-2">
                    {mergeFiles.length < 20 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => open()}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        {isImgToPdf ? "Add Images" : "Add PDFs"}
                      </Button>
                    )}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRemove}
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear
                    </Button>
                  </div>
                </div>

                <ul className="space-y-2">
                  {mergeFiles.map((file, idx) => (
                    <li
                      key={`${file.name}-${file.size}-${idx}`}
                      className="flex items-center justify-between gap-2 border-[2px] border-ink bg-cream px-3 py-2 shadow-[2px_2px_0_0_#12302B]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center border-2 border-ink bg-amber-soft font-pixel text-xs font-bold text-ink">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-ink sm:text-sm">
                            {file.name}
                          </p>
                          <p className="text-[11px] text-ink/70">
                            {formatBytes(file.size)}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveMergeFile(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move ${file.name} up`}
                          className="cursor-pointer border-2 border-ink bg-sage/30 p-1 text-ink hover:bg-sage/60 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveMergeFile(idx, 1)}
                          disabled={idx === mergeFiles.length - 1}
                          aria-label={`Move ${file.name} down`}
                          className="cursor-pointer border-2 border-ink bg-sage/30 p-1 text-ink hover:bg-sage/60 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeMergeFile(idx)}
                          aria-label={`Remove ${file.name}`}
                          className="cursor-pointer border-2 border-ink bg-coral/20 p-1 text-coral-dark hover:bg-coral/40"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : selectedFile ? (
              <div className="pixel-box bg-sage/40 p-3.5 sm:p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center border-[3px] border-ink bg-cream shadow-[3px_3px_0_0_#12302B] sm:h-11 sm:w-11">
                      <FileText
                        className="h-5 w-5 text-coral-dark"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ink">
                        {selectedFile.name}
                      </p>
                      <p className="trust-body text-xs">
                        {formatBytes(selectedFile.size)} · Ready for the press
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleRemove}
                    className="shrink-0"
                    aria-label={`Remove ${selectedFile.name}`}
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                    Remove
                  </Button>
                </div>
              </div>
            ) : null}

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

            {(isMultiQueueTool ? mergeFiles.length > 0 : selectedFile) && (
              <div className="animate-receipt-slide mt-4">
                {isSplit && (
                  <div className="space-y-3">
                    <p
                      id="split-mode-label"
                      className="text-xs font-bold uppercase tracking-wider text-ink"
                    >
                      Split Mode
                    </p>
                    <div
                      role="radiogroup"
                      aria-labelledby="split-mode-label"
                      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={splitMode === "all"}
                        onClick={() => setSplitMode("all")}
                        className={`pixel-btn cursor-pointer px-3.5 py-2.5 text-left ${
                          splitMode === "all"
                            ? "border-ink bg-pine text-white"
                            : "border-ink/70 bg-cream text-ink hover:bg-sage/40"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-lg font-bold">
                            All Pages (.zip)
                          </span>
                          {splitMode === "all" && (
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p
                          className={`mt-1 text-xs ${
                            splitMode === "all" ? "text-cream/90" : "text-ink/75"
                          }`}
                        >
                          Every page saved as its own PDF inside a ZIP archive
                        </p>
                      </button>

                      <button
                        type="button"
                        role="radio"
                        aria-checked={splitMode === "range"}
                        onClick={() => setSplitMode("range")}
                        className={`pixel-btn cursor-pointer px-3.5 py-2.5 text-left ${
                          splitMode === "range"
                            ? "border-ink bg-amber text-ink"
                            : "border-ink/70 bg-cream text-ink hover:bg-amber-soft/45"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-pixel text-lg font-bold">
                            Custom Range (.pdf)
                          </span>
                          {splitMode === "range" && (
                            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <p className="mt-1 text-xs text-ink/80">
                          Extract specific pages into one new PDF
                        </p>
                      </button>
                    </div>

                    {splitMode === "range" && (
                      <div>
                        <label
                          htmlFor="split-page-ranges"
                          className="mb-1 block text-xs font-bold uppercase tracking-wider text-ink"
                        >
                          Pages to Extract
                        </label>
                        <input
                          id="split-page-ranges"
                          type="text"
                          value={splitRanges}
                          onChange={(e) => setSplitRanges(e.target.value)}
                          placeholder="e.g. 1-3, 5, 8-10"
                          className="w-full border-[3px] border-ink bg-cream px-3 py-2 font-mono text-sm text-ink placeholder:text-ink/45 focus:outline-none focus:ring-2 focus:ring-pine"
                        />
                      </div>
                    )}
                  </div>
                )}

                {!isConverterTool && (
                  <>
                    <p
                      id="compression-level-label"
                      className="mb-2 text-xs font-bold uppercase tracking-wider text-ink"
                    >
                      Compression Level
                    </p>
                    <div
                      role="radiogroup"
                      aria-labelledby="compression-level-label"
                      className="grid grid-cols-1 gap-3 sm:grid-cols-3"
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
                            className={`pixel-btn min-w-0 cursor-pointer overflow-hidden px-2.5 py-2.5 text-left ${
                              selected
                                ? lvl.selectedClass
                                : `bg-cream text-ink ${lvl.accentClass}`
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <div className="flex min-w-0 items-center gap-1.5">
                                {lvl.icon === "low" && (
                                  <PixelDocStack className="h-4 w-4 shrink-0" />
                                )}
                                {lvl.icon === "recommended" && (
                                  <PixelSproutStar className="h-4 w-4 shrink-0" />
                                )}
                                {lvl.icon === "high" && (
                                  <PixelSingleSheet className="h-4 w-4 shrink-0" />
                                )}
                                <span className="font-pixel text-[15px] leading-none font-bold">
                                  {lvl.label}
                                </span>
                              </div>
                              {selected ? (
                                <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              ) : (
                                <span
                                  className={`shrink-0 border border-ink px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                                    lvl.id === "recommended"
                                      ? "bg-amber-soft text-ink"
                                      : "bg-sage/60 text-ink"
                                  }`}
                                >
                                  {lvl.badge}
                                </span>
                              )}
                            </div>
                            <div
                              className={`mt-1.5 text-xs leading-snug ${
                                selected
                                  ? lvl.id === "recommended"
                                    ? "text-[#10181A]/90"
                                    : "text-white/95"
                                  : "trust-body"
                              }`}
                            >
                              <div>{lvl.desc}</div>
                              <div className="opacity-85">{lvl.subdesc}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </>
                )}

                <div className="mt-5 flex flex-col items-center gap-4 sm:flex-row">
                  <div className="hidden shrink-0 sm:block">
                    <PixelRobotPress />
                  </div>
                  <Button
                    type="button"
                    size="lg"
                    onClick={handlePrimaryAction}
                    className="w-full min-w-0 font-pixel text-xl sm:w-auto sm:flex-1"
                  >
                    {isImgToPdf
                      ? `Convert ${mergeFiles.length} Image${mergeFiles.length === 1 ? "" : "s"} to PDF`
                      : isMerge
                        ? `Merge ${mergeFiles.length} PDF${mergeFiles.length === 1 ? "" : "s"}`
                        : isSplit
                          ? splitMode === "all"
                            ? "Split All Pages"
                            : "Extract Pages"
                          : isPdfToJpg
                            ? "Convert to JPGs (.zip)"
                            : isPdfToWord
                              ? "Convert to Word (.docx)"
                              : isWordToPdf
                                ? "Convert to PDF"
                                : isStripMetadata
                                ? "Strip Metadata"
                                : "Compress PDF"}
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
