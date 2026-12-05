import Link from "next/link";
import { DocGroveLogo } from "@/components/pixel-art";
import { Button } from "@/components/ui/button";

export function Navbar() {
  return (
    <header className="sticky top-0 z-40 w-full border-b-[3px] border-ink bg-cream/95 backdrop-blur-xs">
      <nav
        aria-label="Primary navigation"
        className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3 sm:px-6"
      >
        <Link
          href="#top"
          className="rounded-[2px] focus-visible:outline-[3px] focus-visible:outline-ink focus-visible:outline-offset-2"
        >
          <DocGroveLogo />
        </Link>

        <div className="hidden items-center gap-6 text-sm font-bold sm:flex">
          <a
            href="#compress"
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

        <a href="#compress">
          <Button size="sm" className="sm:h-10 sm:px-4 sm:text-sm">
            Compress a PDF
          </Button>
        </a>
      </nav>
    </header>
  );
}
