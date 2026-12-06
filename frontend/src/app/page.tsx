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
import { ScrollToTopOnLoad } from "@/components/scroll-to-top-on-load";
import { ActiveToolProvider } from "@/components/tool-context";
import { HeroHeading } from "@/components/hero-heading";

export default function Home() {
  return (
    <ActiveToolProvider>
      <div id="top" className="flex min-h-screen flex-col bg-sage text-ink">
        <ScrollToTopOnLoad />
        <Navbar />

      <main className="flex-1">
        {/* Hero with layered pixel sky, drifting clouds & forest clearing locked to 100dvh */}
        <section className="relative flex min-h-[calc(100dvh-67px)] flex-col justify-between overflow-hidden pt-4 pb-0 [@media(max-height:650px)]:min-h-0">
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

          <div className="relative z-10 mx-auto my-auto max-w-3xl px-4 py-4 text-center sm:px-6">
            <HeroHeading />
          </div>

          {/* Forest Clearing: flanking pines & central press crate anchored to bottom grass line */}
          <div className="relative w-full">
            {/* Green pixel ground strip flush at the bottom edge of the first viewport */}
            <div
              className="pixel-grass-strip pointer-events-none absolute inset-x-0 bottom-0 h-5 w-full"
              aria-hidden="true"
            />

            <div className="relative z-10 mx-auto flex max-w-7xl items-end justify-center gap-6 px-4 pb-4 sm:px-8 sm:pb-5 md:gap-12 lg:gap-16">
              {/* Left pines: spaced away from crate, resting on the grass line */}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-end gap-3 md:flex"
              >
                <VoxelPine size="lg" className="pine-sway-target hidden lg:block" />
                <VoxelPine size="sm" className="pine-sway-target" />
              </div>

              {/* Central Press Crate */}
              <div className="w-full max-w-2xl min-w-0 flex-1">
                <PdfPressPanel />
              </div>

              {/* Right pines: spaced away from crate, resting on the grass line */}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-end gap-3 md:flex"
              >
                <VoxelPine size="sm" className="pine-sway-target" />
                <VoxelPine size="lg" className="pine-sway-target hidden lg:block" />
              </div>
            </div>
          </div>
        </section>

        <TrustSection />

        {/* Tools + Footer framed together in one viewport */}
        <div
          id="tools"
          className="flex min-h-[calc(100dvh-67px)] scroll-mt-[67px] flex-col justify-between [@media(max-height:650px)]:min-h-0"
        >
          <GroveToolsSection />
          <Footer />
        </div>
      </main>
      </div>
    </ActiveToolProvider>
  );
}
