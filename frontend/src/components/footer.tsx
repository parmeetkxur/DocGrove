import { DocGroveLogo, PixelWaterStrip } from "@/components/pixel-art";

export function Footer() {
  return (
    <footer className="w-full">
      <PixelWaterStrip />
      <div className="bg-ink text-cream">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-block bg-cream px-2.5 py-1 pixel-box">
              <DocGroveLogo />
            </div>
            <p className="text-xs text-sage">
              Smaller PDFs today. More document tools coming soon.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <nav aria-label="Footer navigation" className="flex items-center gap-4 font-bold">
              <a href="#compress" className="text-cream hover:text-amber transition-colors">
                Compress
              </a>
              <a href="#security" className="text-cream hover:text-amber transition-colors">
                Security
              </a>
              <a href="#tools" className="text-cream hover:text-amber transition-colors">
                Tools
              </a>
            </nav>
            <span className="hidden text-sage/75 lg:inline">
              · Ghostscript-powered · Ephemeral processing
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
