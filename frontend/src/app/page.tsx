import { Navbar } from "@/components/navbar";
import { PixelCloud, VoxelPine } from "@/components/pixel-art";
import { PdfPressPanel } from "@/components/pdf-press-panel";
import { TrustSection } from "@/components/trust-section";
import { GroveToolsSection } from "@/components/grove-tools-section";
import { Footer } from "@/components/footer";

export default function Home() {
  return (
    <div id="top" className="flex min-h-screen flex-col bg-sage text-ink">
      <Navbar />

      <main className="flex-1">
        {/* Hero with layered pixel sky & grove scenery (tightened so crate is above the fold) */}
        <section className="relative overflow-hidden pt-5 pb-6 sm:pt-7 sm:pb-8">
          {/* Drifting pixel clouds (hidden on narrow mobile for clean readability) */}
          <PixelCloud className="pointer-events-none absolute top-4 left-6 hidden opacity-90 sm:block animate-cloud-drift" />
          <PixelCloud className="pointer-events-none absolute top-8 right-10 hidden opacity-85 md:block animate-cloud-drift-slow" />

          <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
            <p className="inline-block border-[3px] border-ink bg-cream px-3 py-0.5 text-[11px] font-bold shadow-[3px_3px_0_0_#12302B] sm:text-xs">
              Smaller PDFs today. More document tools coming soon.
            </p>
            <h1 className="mt-3 font-pixel text-3xl font-bold leading-tight text-ink sm:text-5xl">
              Compress PDF Files Without the Hassle.
            </h1>
            <p className="mx-auto mt-2.5 max-w-xl text-xs leading-relaxed text-ink/85 sm:text-sm">
              Drop a PDF into our Ghostscript-powered paper press, pick your
              compression level, and download a lighter file in seconds.
            </p>
          </div>

          {/* Flanking voxel pines on grass platforms (sway on drag-over) */}
          <div
            aria-hidden="true"
            className="mx-auto mt-3 flex max-w-5xl items-end justify-between px-4 sm:px-6"
          >
            <div className="hidden items-end gap-2 sm:flex">
              <VoxelPine size="sm" className="pine-sway-target" />
              <VoxelPine size="sm" className="pine-sway-target opacity-90" />
            </div>
            <div className="hidden items-end gap-2 sm:flex">
              <VoxelPine size="sm" className="pine-sway-target opacity-90" />
              <VoxelPine size="sm" className="pine-sway-target" />
            </div>
          </div>

          {/* Grass platform strip */}
          <div className="pixel-grass-strip h-4 w-full" aria-hidden="true" />
        </section>

        <PdfPressPanel />
        <TrustSection />
        <GroveToolsSection />
      </main>

      <Footer />
    </div>
  );
}
