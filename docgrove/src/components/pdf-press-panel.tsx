import { PixelRobotPress } from "@/components/pixel-art";
import { Button } from "@/components/ui/button";

const LEVELS = [
  { id: "low", label: "Low", desc: "Best quality" },
  { id: "recommended", label: "Recommended", desc: "Balanced" },
  { id: "high", label: "High", desc: "Smallest file" },
] as const;

export function PdfPressPanel() {
  return (
    <section
      id="compress"
      aria-label="PDF Compression Press"
      className="relative z-10 mx-auto -mt-4 w-full max-w-3xl px-4 pb-8 sm:px-6"
    >
      <div className="pixel-box-lg bg-cream p-5 sm:p-7">
        {/* Crate dropzone placeholder (interactive in Phase 3) */}
        <div className="border-[3px] border-dashed border-ink bg-sage/45 p-6 text-center sm:p-8">
          <div className="mx-auto mb-3 flex justify-center">
            <PixelRobotPress />
          </div>
          <p className="font-pixel text-2xl font-bold text-ink">
            Drop your PDF into the press crate
          </p>
          <p className="mt-1 text-xs text-ink/80 sm:text-sm">
            1 PDF file up to 50 MB · Interactive upload coming in Phase 3
          </p>
        </div>

        {/* Compression level selector */}
        <div className="mt-5">
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-ink">
            Compression Level
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {LEVELS.map((lvl) => {
              const isDefault = lvl.id === "recommended";
              return (
                <div
                  key={lvl.id}
                  className={`pixel-box px-3.5 py-3 text-left ${
                    isDefault ? "bg-pine text-white" : "bg-cream text-ink"
                  }`}
                >
                  <div className="font-pixel text-lg font-bold">{lvl.label}</div>
                  <div
                    className={`text-xs ${
                      isDefault ? "text-cream/90" : "text-ink/75"
                    }`}
                  >
                    {lvl.desc}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Large Compress button (disabled until file chosen) */}
        <div className="mt-6">
          <Button size="lg" disabled className="w-full font-pixel text-xl">
            Compress PDF
          </Button>
        </div>
      </div>
    </section>
  );
}
