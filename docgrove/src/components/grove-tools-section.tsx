import { PixelSapling, VoxelPine } from "@/components/pixel-art";

const UPCOMING_TOOLS = [
  "PDF to Word",
  "Word to PDF",
  "Merge",
  "Split",
  "PDF to JPG",
  "JPG to PDF",
];

export function GroveToolsSection() {
  return (
    <section
      id="tools"
      aria-labelledby="tools-heading"
      className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6"
    >
      <div className="mb-8 text-center">
        <span className="inline-block border-[3px] border-ink bg-pine px-3 py-1 text-xs font-bold uppercase tracking-wider text-white shadow-[3px_3px_0_0_#12302B]">
          The Grove
        </span>
        <h2
          id="tools-heading"
          className="mt-3 font-pixel text-3xl font-bold text-ink sm:text-4xl"
        >
          A Growing Toolkit of Trees
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-ink/85">
          Our vision:{" "}
          <span className="font-bold">
            Compress, convert and manage your documents.
          </span>{" "}
          One focused tool at a time.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* Available tool: full-grown pine */}
        <a
          href="#compress"
          className="pixel-box bg-cream p-5 flex flex-col items-center text-center transition-transform duration-100 hover:-translate-y-1 focus-visible:outline-[3px] focus-visible:outline-ink sm:col-span-2 lg:col-span-1"
        >
          <span className="mb-2 inline-block border-2 border-ink bg-pine px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
            Available
          </span>
          <VoxelPine size="sm" className="my-2" />
          <h3 className="font-pixel text-2xl font-bold text-ink">
            Compress PDF
          </h3>
          <p className="mt-1 text-xs text-ink/80">
            Shrink PDF size with real Ghostscript presets.
          </p>
        </a>

        {/* Coming Soon tools: saplings, not clickable */}
        {UPCOMING_TOOLS.map((tool) => (
          <div
            key={tool}
            aria-disabled="true"
            className="pixel-box bg-cream/75 p-5 flex flex-col items-center text-center opacity-85 select-none"
          >
            <span className="mb-2 inline-block border-2 border-ink bg-sage px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
              Coming Soon
            </span>
            <PixelSapling className="my-3" />
            <h3 className="font-pixel text-xl font-bold text-ink">{tool}</h3>
            <p className="mt-1 text-xs text-ink/70">Sprouting in a future release.</p>
          </div>
        ))}
      </div>
    </section>
  );
}
