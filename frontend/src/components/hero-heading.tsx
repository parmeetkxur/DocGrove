"use client";

import { useActiveTool } from "@/components/tool-context";

const TOOL_HEADINGS = {
  compress: "Compress PDF Files Without the Hassle.",
  "pdf-to-word": "Convert PDF to Word Without the Hassle.",
  "word-to-pdf": "Convert Word to PDF Without the Hassle.",
  merge: "Merge PDF Files Without the Hassle.",
  split: "Split PDF Files Without the Hassle.",
  "pdf-to-jpg": "Convert PDF to JPG Without the Hassle.",
  "img-to-pdf": "Convert Images to PDF Without the Hassle.",
  "strip-metadata": "Strip PDF Metadata Without the Hassle.",
} as const;

export function HeroHeading() {
  const { activeTool } = useActiveTool();
  return (
    <h1 className="font-pixel text-3xl font-bold leading-tight text-ink sm:text-5xl">
      {TOOL_HEADINGS[activeTool]}
    </h1>
  );
}
