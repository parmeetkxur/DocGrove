import { MessageSquare } from "lucide-react";
import { DocGroveLogo, PixelWaterStrip } from "@/components/pixel-art";

function TinySprout() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="block shrink-0"
    >
      <rect x="1" y="2" width="2" height="2" fill="#5F8F76" />
      <rect x="5" y="1" width="2" height="2" fill="#5F8F76" />
      <rect x="3" y="3" width="2" height="5" fill="#12302B" />
    </svg>
  );
}

function TinyLeafTuft() {
  return (
    <svg
      width="14"
      height="12"
      viewBox="0 0 7 6"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="block shrink-0"
    >
      <rect x="1" y="2" width="1" height="4" fill="#4F7B64" />
      <rect x="3" y="1" width="1" height="5" fill="#5F8F76" />
      <rect x="5" y="2" width="1" height="4" fill="#4F7B64" />
    </svg>
  );
}

function TinyAmberSprout() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="block shrink-0"
    >
      <rect x="3" y="1" width="2" height="2" fill="#E9A83B" />
      <rect x="1" y="3" width="2" height="2" fill="#5F8F76" />
      <rect x="5" y="3" width="2" height="2" fill="#5F8F76" />
      <rect x="3" y="3" width="2" height="5" fill="#12302B" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="w-full">
      {/* Grounded pixel sprout seam seated directly on the top border line */}
      <div
        aria-hidden="true"
        className="relative z-10 mx-auto -mb-[3px] flex h-4 max-w-6xl items-end justify-center gap-6 px-4 sm:gap-8"
      >
        <TinySprout />
        <TinyLeafTuft />
        <TinyAmberSprout />
        <TinySprout />
        <TinyLeafTuft />
        <span className="hidden sm:inline-flex items-end gap-8">
          <TinySprout />
          <TinyAmberSprout />
          <TinyLeafTuft />
        </span>
        <span className="hidden md:inline-flex items-end gap-8">
          <TinySprout />
          <TinyLeafTuft />
          <TinyAmberSprout />
        </span>
      </div>

      <PixelWaterStrip />
      <div className="bg-ink text-cream">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-3 px-4 py-3.5 sm:grid-cols-3 sm:px-6">
          {/* Left: Logo badge */}
          <div className="justify-self-start">
            <div className="inline-flex items-center bg-cream px-2.5 py-1 pixel-box">
              <DocGroveLogo />
            </div>
          </div>

          {/* Center: Copyright */}
          <p className="text-xs text-sage/85 sm:justify-self-center">
            &copy; 2026 DocGrove
          </p>

          {/* Right: Feedback link */}
          <div className="sm:justify-self-end">
            <a
              href="https://github.com/parmeetkxur/DocGrove/issues/new"
              target="_blank"
              rel="noopener noreferrer"
              className="pixel-btn inline-flex items-center gap-1.5 bg-cream px-3 py-1 text-xs font-bold text-ink hover:bg-amber-soft"
            >
              <MessageSquare className="h-3.5 w-3.5 text-pine" aria-hidden="true" />
              Feedback
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
