"use client";

import Link from "next/link";
import posthog from "posthog-js";
import { DocGroveLogo } from "@/components/pixel-art";
import { Button } from "@/components/ui/button";
import { useActiveTool } from "@/components/tool-context";
import { ThemeToggle } from "@/components/theme-toggle";

export function Navbar() {
  const { setActiveTool } = useActiveTool();

  const selectCompress = (source: "navbar_link" | "navbar_cta") => {
    posthog.capture("tool_selected", { tool: "compress", source });
    setActiveTool("compress");
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b-[3px] border-ink bg-cream/95 backdrop-blur-xs">
      <nav
        aria-label="Primary navigation"
        className="flex w-full items-center justify-between gap-2 px-3 py-3 sm:gap-3 sm:px-8"
      >
        <Link
          href="#top"
          onClick={() => setActiveTool("compress")}
          className="rounded-[2px] focus-visible:outline-[3px] focus-visible:outline-ink focus-visible:outline-offset-2"
        >
          <DocGroveLogo />
        </Link>

        <div className="hidden items-center gap-6 text-sm font-bold sm:flex">
          <a
            href="#top"
            onClick={() => selectCompress("navbar_link")}
            className="hover:text-coral-dark transition-colors underline-offset-4 hover:underline"
          >
            Compress
          </a>
          <a
            href="#security"
            className="hover:text-coral-dark transition-colors underline-offset-4 hover:underline"
          >
            Security
          </a>
          <a
            href="#tools"
            className="hover:text-coral-dark transition-colors underline-offset-4 hover:underline"
          >
            Tools
          </a>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <a href="#top" onClick={() => selectCompress("navbar_cta")}>
            <Button size="sm" className="sm:h-10 sm:px-4 sm:text-sm">
              Compress a PDF
            </Button>
          </a>
        </div>
      </nav>
    </header>
  );
}
