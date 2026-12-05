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
        {/* Hero with layered pixel sky, drifting clouds & forest clearing */}
        <section className="relative overflow-hidden pt-4 pb-6 sm:pt-6 sm:pb-8">
          {/* Drifting pixel clouds (hidden on narrow mobile for clean readability) */}
          <PixelCloud className="pointer-events-none absolute top-3 left-6 hidden opacity-90 sm:block animate-cloud-drift" />
          <PixelCloud className="pointer-events-none absolute top-6 right-10 hidden opacity-85 md:block animate-cloud-drift-slow" />

          <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
            <p className="inline-block border-[3px] border-ink bg-cream px-3 py-0.5 text-[11px] font-bold shadow-[3px_3px_0_0_#12302B] sm:text-xs">
              Smaller PDFs today. More document tools coming soon.
            </p>
            <h1 className="mt-2.5 font-pixel text-3xl font-bold leading-tight text-ink sm:text-5xl">
              Compress PDF Files Without the Hassle.
            </h1>
          </div>

          {/* Forest Clearing: flanking pixel pines + central press crate straddling the grass line */}
          <div className="relative mt-5 sm:mt-6">
            {/* Green pixel ground strip anchored behind the clearing base */}
            <div
              className="pixel-grass-strip pointer-events-none absolute inset-x-0 bottom-3 h-5 w-full"
              aria-hidden="true"
            />

            <div className="relative z-10 mx-auto flex max-w-6xl flex-col items-center justify-center gap-4 px-4 sm:px-6 lg:flex-row lg:items-end lg:gap-6">
              {/* Left pine pair (compact row above crate on mobile/tablet, flanking left on desktop) */}
              <div
                aria-hidden="true"
                className="flex shrink-0 items-end gap-2 lg:pb-6"
              >
                <VoxelPine size="lg" className="pine-sway-target hidden sm:block" />
                <VoxelPine size="sm" className="pine-sway-target" />
              </div>

              {/* Central Press Crate */}
              <div className="w-full max-w-2xl min-w-0 flex-1">
                <PdfPressPanel />
              </div>

              {/* Right pine pair (flanking right on desktop) */}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-end gap-2 lg:flex lg:pb-6"
              >
                <VoxelPine size="sm" className="pine-sway-target" />
                <VoxelPine size="lg" className="pine-sway-target" />
              </div>
            </div>
          </div>
        </section>

        <TrustSection />
        <GroveToolsSection />
      </main>

      <Footer />
    </div>
  );
}
