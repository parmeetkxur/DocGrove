import { Navbar } from "@/components/navbar";
import {
  PixelBird,
  PixelCloud,
  PixelWildflower,
  VoxelPine,
} from "@/components/pixel-art";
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
        <section className="relative overflow-hidden pt-4 pb-6 sm:pt-5 sm:pb-8">
          {/* Drifting pixel clouds (hidden on narrow mobile for clean readability) */}
          <PixelCloud className="pointer-events-none absolute top-3 left-6 hidden opacity-90 sm:block animate-cloud-drift" />
          <PixelCloud className="pointer-events-none absolute top-6 right-10 hidden opacity-85 md:block animate-cloud-drift-slow" />

          {/* Subtle pixel birds gliding in the upper sky */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-4 left-[20%] hidden opacity-65 sm:block animate-bird-glide"
          >
            <PixelBird />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-11 right-[22%] hidden opacity-60 md:block animate-bird-glide"
          >
            <PixelBird className="scale-90" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-5 right-[29%] hidden opacity-70 lg:block animate-bird-glide"
          >
            <PixelBird className="scale-75" />
          </div>

          <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h1 className="font-pixel text-3xl font-bold leading-tight text-ink sm:text-5xl">
              Compress PDF Files Without the Hassle.
            </h1>
          </div>

          {/* Forest Clearing: flanking pixel pines on md+ & central press crate straddling the grass line */}
          <div className="relative mt-4 sm:mt-5">
            {/* Green pixel ground strip anchored behind the clearing base */}
            <div
              className="pixel-grass-strip pointer-events-none absolute inset-x-0 bottom-3 h-5 w-full"
              aria-hidden="true"
            />

            <div className="relative z-10 mx-auto flex max-w-6xl items-end justify-center gap-4 px-4 sm:px-6 md:gap-6">
              {/* Left pine pair + wildflowers (flanking left on md+ screens, hidden on narrow mobile) */}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-end gap-2 pb-6 md:flex"
              >
                <PixelWildflower variant="coral" className="-mr-1" />
                <VoxelPine size="lg" className="pine-sway-target hidden lg:block" />
                <PixelWildflower variant="cream" />
                <VoxelPine size="sm" className="pine-sway-target" />
              </div>

              {/* Central Press Crate */}
              <div className="w-full max-w-2xl min-w-0 flex-1">
                <PdfPressPanel />
              </div>

              {/* Right pine pair + wildflowers (flanking right on md+ screens, hidden on narrow mobile) */}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-end gap-2 pb-6 md:flex"
              >
                <VoxelPine size="sm" className="pine-sway-target" />
                <PixelWildflower variant="amber" />
                <VoxelPine size="lg" className="pine-sway-target hidden lg:block" />
                <PixelWildflower variant="coral" className="-ml-1" />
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
