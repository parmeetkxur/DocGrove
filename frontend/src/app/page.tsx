import { Navbar } from "@/components/navbar";
import {
  PixelBird,
  PixelCloud,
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
        {/* Hero with layered pixel sky, drifting clouds & forest clearing filling the first viewport */}
        <section className="relative flex min-h-[calc(100dvh-68px)] flex-col justify-center overflow-hidden py-6 sm:py-8">
          {/* Drifting pixel clouds (hidden on narrow mobile for clean readability) */}
          <PixelCloud className="pointer-events-none absolute top-5 left-6 hidden opacity-90 sm:block animate-cloud-drift" />
          <PixelCloud className="pointer-events-none absolute top-8 right-10 hidden opacity-85 md:block animate-cloud-drift-slow" />

          {/* Subtle pixel birds gliding in the upper sky */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-6 left-[20%] hidden opacity-65 sm:block animate-bird-glide"
          >
            <PixelBird />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-14 right-[22%] hidden opacity-60 md:block animate-bird-glide"
          >
            <PixelBird className="scale-90" />
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-7 right-[29%] hidden opacity-70 lg:block animate-bird-glide"
          >
            <PixelBird className="scale-75" />
          </div>

          <div className="relative z-10 mx-auto max-w-3xl px-4 text-center sm:px-6">
            <h1 className="font-pixel text-3xl font-bold leading-tight text-ink sm:text-5xl">
              Compress PDF Files Without the Hassle.
            </h1>
          </div>

          {/* Forest Clearing: distant + foreground flanking pines & central press crate */}
          <div className="relative mt-6 sm:mt-8">
            {/* Green pixel ground strip anchored behind the clearing base */}
            <div
              className="pixel-grass-strip pointer-events-none absolute inset-x-0 bottom-3 h-5 w-full"
              aria-hidden="true"
            />

            <div className="relative z-10 mx-auto flex max-w-7xl items-end justify-center gap-6 px-4 sm:px-8 md:gap-12 lg:gap-16">
              {/* Left pines: distant horizon tree + foreground pair spaced away from crate */}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-end gap-3 pb-6 md:flex"
              >
                <VoxelPine size="lg" className="pine-sway-target hidden lg:block" />
                <VoxelPine size="sm" className="pine-sway-target" />
                <VoxelPine
                  size="sm"
                  className="pine-sway-target mb-1 scale-75 opacity-45 hidden xl:block"
                />
              </div>

              {/* Central Press Crate */}
              <div className="w-full max-w-2xl min-w-0 flex-1">
                <PdfPressPanel />
              </div>

              {/* Right pines: distant horizon tree + foreground pair spaced away from crate */}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-end gap-3 pb-6 md:flex"
              >
                <VoxelPine
                  size="sm"
                  className="pine-sway-target mb-1 scale-75 opacity-45 hidden xl:block"
                />
                <VoxelPine size="sm" className="pine-sway-target" />
                <VoxelPine size="lg" className="pine-sway-target hidden lg:block" />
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
