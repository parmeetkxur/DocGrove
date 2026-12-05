import { DocGroveLogo, PixelWaterStrip } from "@/components/pixel-art";

function TinySprout() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 8 8"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect x="1" y="2" width="2" height="2" fill="#5F8F76" />
      <rect x="5" y="1" width="2" height="2" fill="#5F8F76" />
      <rect x="3" y="3" width="2" height="5" fill="#12302B" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="w-full">
      {/* Low-profile pixel sprout seam along the top edge of the footer */}
      <div
        aria-hidden="true"
        className="mx-auto flex h-4 max-w-6xl items-end justify-between px-8"
      >
        <TinySprout />
        <TinySprout />
        <TinySprout />
        <span className="hidden sm:inline-flex">
          <TinySprout />
        </span>
        <span className="hidden md:inline-flex">
          <TinySprout />
        </span>
        <span className="hidden lg:inline-flex">
          <TinySprout />
        </span>
      </div>

      <PixelWaterStrip />
      <div className="bg-ink text-cream">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-block bg-cream px-2.5 py-1 pixel-box">
              <DocGroveLogo />
            </div>
            <p className="text-xs text-sage">
              Smaller PDFs today. More document tools coming soon.
            </p>
          </div>

          <div className="flex flex-col gap-0.5 text-xs sm:text-right">
            <p className="font-bold text-cream">
              Ghostscript (-dSAFER) · 50 MB max
            </p>
            <p className="text-[11px] text-sage/85">
              Files unlinked on stream close or error
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
