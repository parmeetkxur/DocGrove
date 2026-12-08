import { Navbar } from "@/components/navbar";
import {
  PixelBird,
  PixelCloud,
  PixelFireflies,
  PixelLantern,
  PixelStars,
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
        {/* Hero with layered pixel sky, drifting clouds & forest clearing */}
        <section className="relative flex min-h-[calc(100dvh-67px)] flex-col justify-between overflow-x-clip pt-8 pb-0 md:pt-4 [@media(max-height:650px)]:min-h-0">
          {/* Night sky stars & drifting fireflies (fade in on dark mode) */}
          <PixelStars />
          <PixelFireflies />

          {/* Drifting pixel clouds (exit outward & fade in dark mode) */}
          <div className="day-cloud-left pointer-events-none absolute top-2 left-2 origin-top-left scale-[0.55] opacity-75 sm:top-5 sm:left-6 sm:scale-100 sm:opacity-90">
            <PixelCloud className="animate-cloud-drift" />
          </div>
          <div className="day-cloud-right pointer-events-none absolute top-3 right-2 origin-top-right scale-[0.5] opacity-70 md:top-8 md:right-10 md:scale-100 md:opacity-85">
            <PixelCloud className="animate-cloud-drift-slow" />
          </div>

          {/* Subtle pixel birds gliding in the upper sky (fly upward & fade in dark mode) */}
          <div
            aria-hidden="true"
            className="day-bird-exit pointer-events-none absolute top-3 left-[24%] scale-75 opacity-60 sm:top-6 sm:left-[20%] sm:scale-100 sm:opacity-65"
          >
            <div className="animate-bird-glide">
              <PixelBird />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="day-bird-exit pointer-events-none absolute top-5 right-[24%] scale-75 opacity-55 md:top-14 md:right-[22%] md:scale-100 md:opacity-60"
          >
            <div className="animate-bird-glide" style={{ animationDelay: "-4.5s" }}>
              <PixelBird className="scale-90" />
            </div>
          </div>
          <div
            aria-hidden="true"
            className="day-bird-exit pointer-events-none absolute top-7 right-[29%] hidden opacity-70 lg:block"
          >
            <div className="animate-bird-glide" style={{ animationDelay: "-9s" }}>
              <PixelBird className="scale-75" />
            </div>
          </div>

          <div className="relative z-10 mx-auto my-auto max-w-3xl px-4 pt-6 pb-4 text-center sm:px-6 md:py-4">
            <HeroHeading />
          </div>

          {/* Forest Clearing: flanking pines & central press crate anchored to bottom grass line */}
          <div className="relative w-full">
            {/* Green pixel ground strip flush at the bottom edge of the first viewport */}
            <div
              className="pixel-grass-strip pointer-events-none absolute inset-x-0 bottom-0 h-5 w-full"
              aria-hidden="true"
            />

            <div className="relative z-10 mx-auto flex max-w-7xl items-end justify-center gap-6 px-4 pb-2 sm:px-8 md:pb-5 md:gap-12 lg:gap-16">
              {/* Left pines & night lantern: spaced away from crate, resting on the grass line */}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-end gap-4 md:flex"
              >
                <VoxelPine size="lg" className="pine-sway-target hidden lg:block" />
                <VoxelPine size="sm" className="pine-sway-target" />
                <PixelLantern className="night-lantern-reveal" />
              </div>

              {/* Central Press Crate */}
              <div className="w-full max-w-2xl min-w-0 flex-1">
                <PdfPressPanel />
              </div>

              {/* Right night lantern & pines: spaced away from crate, resting on the grass line */}
              <div
                aria-hidden="true"
                className="hidden shrink-0 items-end gap-4 md:flex"
              >
                <PixelLantern className="night-lantern-reveal" />
                <VoxelPine size="sm" className="pine-sway-target" />
                <VoxelPine size="lg" className="pine-sway-target hidden lg:block" />
              </div>
            </div>

            {/* Mobile-only pines & lanterns resting cleanly on the bottom grass/horizon line below the crate */}
            <div
              aria-hidden="true"
              className="pointer-events-none relative z-10 mx-auto flex max-w-2xl items-end justify-between px-6 pt-4 pb-6 md:hidden"
            >
              <div className="flex items-end gap-2">
                <VoxelPine size="sm" className="pine-sway-target h-10 w-10" />
                <VoxelPine size="sm" className="pine-sway-target h-7 w-7 opacity-85" />
                <PixelLantern className="night-lantern-reveal scale-75 origin-bottom" />
              </div>
              <div className="flex items-end gap-2">
                <PixelLantern className="night-lantern-reveal scale-75 origin-bottom" />
                <VoxelPine size="sm" className="pine-sway-target h-7 w-7 opacity-85" />
                <VoxelPine size="sm" className="pine-sway-target h-10 w-10" />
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
