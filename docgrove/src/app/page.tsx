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
        {/* Hero with layered pixel sky & grove scenery */}
        <section className="relative overflow-hidden pt-10 pb-12 sm:pt-14 sm:pb-16">
          {/* Decorative clouds (hidden on narrow mobile for clean readability) */}
          <PixelCloud className="pointer-events-none absolute top-6 left-4 hidden opacity-90 sm:block animate-float-slow" />
          <PixelCloud className="pointer-events-none absolute top-12 right-8 hidden opacity-85 md:block animate-float-slow" />

          <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
            <p className="inline-block border-[3px] border-ink bg-cream px-3 py-1 text-xs font-bold shadow-[3px_3px_0_0_#12302B]">
              Smaller PDFs today. More document tools coming soon.
            </p>
            <h1 className="mt-5 font-pixel text-4xl font-bold leading-tight text-ink sm:text-5xl md:text-6xl">
              Compress PDF Files Without the Hassle.
            </h1>
            <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-ink/85 sm:text-base">
              Drop a PDF into our Ghostscript-powered paper press, pick your
              compression level, and download a lighter file in seconds.
            </p>
          </div>

          {/* Flanking voxel pines on grass platforms (simplified on mobile) */}
          <div
            aria-hidden="true"
            className="mx-auto mt-8 flex max-w-5xl items-end justify-between px-4 sm:px-6"
          >
            <div className="hidden items-end gap-2 sm:flex">
              <VoxelPine size="lg" />
              <VoxelPine size="sm" />
            </div>
            <div className="hidden items-end gap-2 sm:flex">
              <VoxelPine size="sm" />
              <VoxelPine size="lg" />
            </div>
          </div>

          {/* Grass platform strip */}
          <div className="pixel-grass-strip h-5 w-full" aria-hidden="true" />
        </section>

        <PdfPressPanel />
        <TrustSection />
        <GroveToolsSection />
      </main>

      <Footer />
    </div>
  );
}
