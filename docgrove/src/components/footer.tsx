import { DocGroveLogo, PixelWaterStrip } from "@/components/pixel-art";

const FOOTER_UPCOMING = [
  "PDF to Word",
  "Word to PDF",
  "Merge",
  "Split",
  "PDF to JPG",
  "JPG to PDF",
];

export function Footer() {
  return (
    <footer className="mt-auto w-full">
      <PixelWaterStrip />
      <div className="bg-ink text-cream">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 sm:px-6 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="inline-block bg-cream px-3 py-1.5 pixel-box">
              <DocGroveLogo />
            </div>
            <p className="mt-3 text-xs text-sage">
              Smaller PDFs today. More document tools coming soon.
            </p>
          </div>

          <div className="flex flex-col gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-sage">
              Upcoming Grove Tools (Coming Soon)
            </p>
            <div className="flex flex-wrap gap-2">
              {FOOTER_UPCOMING.map((name) => (
                <span
                  key={name}
                  className="border-2 border-sage/40 bg-ink px-2.5 py-1 text-[11px] text-sage/90"
                >
                  {name} · Coming Soon
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
