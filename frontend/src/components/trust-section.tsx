"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { ShieldCheck, Trash2, LockKeyhole, ArrowRight } from "lucide-react";
import { PixelBird } from "@/components/pixel-art";
import { useTheme } from "@/components/theme-context";

const PIPELINE_STEPS = [
  { step: "01", label: "UUID Upload", detail: "25 MB cap · .pdf" },
  { step: "02", label: "Magic Bytes", detail: "Checks %PDF-" },
  { step: "03", label: "PyMuPDF + GS", detail: "Lossless · /ebook · /screen" },
  { step: "04", label: "Auto-Delete", detail: "Unlinked on close" },
];

const TRUST_ITEMS = [
  {
    icon: ShieldCheck,
    tag: "01 // ENGINE",
    title: "Hybrid PyMuPDF + GS",
    description: (
      <>
        Processed by{" "}
        <span className="trust-highlight whitespace-nowrap">
          PyMuPDF + Ghostscript
        </span>{" "}
        with lossless &amp; DPI-aware presets.
      </>
    ),
  },
  {
    icon: Trash2,
    tag: "02 // EPHEMERAL",
    title: "Automatic File Deletion",
    description: (
      <>
        Temp files are{" "}
        <span className="trust-highlight">deleted immediately</span> on
        download, error, or disconnect.
      </>
    ),
  },
  {
    icon: LockKeyhole,
    tag: "03 // ZERO-LOG",
    title: "No Accounts or Storage",
    description: (
      <>
        <span className="trust-highlight">No sign-ups, no database</span>, and
        stale uploads swept on startup.
      </>
    ),
  },
];

interface FixedTrajectory {
  tx: number;
  ty: number;
  delay: number;
  scale: number;
  size: number;
}

const CARD_BIRD_PATHS: ReadonlyArray<ReadonlyArray<FixedTrajectory>> = [
  [
    { tx: 68, ty: -14, delay: 0, scale: 0.9, size: 2 },
    { tx: 76, ty: -22, delay: 400, scale: 0.8, size: 2 },
    { tx: 60, ty: -8, delay: 800, scale: 0.75, size: 2 },
  ],
  [
    { tx: 72, ty: -16, delay: 0, scale: 0.9, size: 2 },
    { tx: 64, ty: -10, delay: 420, scale: 0.8, size: 2 },
  ],
  [
    { tx: 66, ty: -18, delay: 0, scale: 0.85, size: 2 },
    { tx: 74, ty: -12, delay: 400, scale: 0.8, size: 2 },
    { tx: 58, ty: -24, delay: 820, scale: 0.75, size: 2 },
  ],
];

const CARD_FIREFLY_PATHS: ReadonlyArray<ReadonlyArray<FixedTrajectory>> = [
  [
    { tx: 56, ty: -14, delay: 0, scale: 1, size: 3 },
    { tx: 66, ty: -20, delay: 420, scale: 1, size: 2 },
    { tx: 48, ty: -8, delay: 840, scale: 1, size: 2 },
  ],
  [
    { tx: 60, ty: -16, delay: 0, scale: 1, size: 3 },
    { tx: 50, ty: -10, delay: 440, scale: 1, size: 2 },
  ],
  [
    { tx: 54, ty: -18, delay: 0, scale: 1, size: 3 },
    { tx: 64, ty: -10, delay: 420, scale: 1, size: 2 },
    { tx: 46, ty: -22, delay: 840, scale: 1, size: 2 },
  ],
];

export function TrustSection() {
  const { theme } = useTheme();
  const [activeBurst, setActiveBurst] = useState<Record<number, number>>({});
  const timersRef = useRef<Record<number, number>>({});

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of Object.values(timers)) {
        window.clearTimeout(id);
      }
    };
  }, []);

  const handleCardEnter = useCallback((cardIndex: number) => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    if (timersRef.current[cardIndex]) {
      window.clearTimeout(timersRef.current[cardIndex]);
    }

    setActiveBurst((prev) => ({
      ...prev,
      [cardIndex]: (prev[cardIndex] || 0) + 1,
    }));

    timersRef.current[cardIndex] = window.setTimeout(() => {
      setActiveBurst((prev) => {
        const next = { ...prev };
        delete next[cardIndex];
        return next;
      });
    }, 3050);
  }, []);

  const handleCardLeave = useCallback((cardIndex: number) => {
    if (timersRef.current[cardIndex]) {
      window.clearTimeout(timersRef.current[cardIndex]);
      delete timersRef.current[cardIndex];
    }
    setActiveBurst((prev) => {
      if (!(cardIndex in prev)) return prev;
      const next = { ...prev };
      delete next[cardIndex];
      return next;
    });
  }, []);

  const isDark = theme === "dark";

  return (
    <section
      id="security"
      aria-labelledby="security-heading"
      className="mx-auto flex min-h-[calc(100dvh-67px)] w-full max-w-7xl scroll-mt-[67px] flex-col justify-evenly gap-6 px-4 pt-10 pb-12 sm:gap-5 sm:px-8 sm:py-6 [@media(max-height:650px)]:min-h-0"
    >
      <div className="text-center">
        <span className="inline-block border-[3px] border-ink bg-cream px-3 py-0.5 text-xs font-bold uppercase tracking-wider shadow-[3px_3px_0_0_#12302B]">
          Privacy &amp; Safety
        </span>
        <h2
          id="security-heading"
          className="mt-3 font-pixel text-3xl font-bold text-ink sm:text-4xl"
        >
          Built for Temporary Processing
        </h2>
      </div>

      <div className="grid gap-5 md:grid-cols-3 md:gap-6">
        {TRUST_ITEMS.map((item, cardIndex) => {
          const Icon = item.icon;
          const burstId = activeBurst[cardIndex];
          const paths = isDark
            ? CARD_FIREFLY_PATHS[cardIndex]
            : CARD_BIRD_PATHS[cardIndex];

          return (
            <div
              key={item.title}
              onMouseEnter={() => handleCardEnter(cardIndex)}
              onMouseLeave={() => handleCardLeave(cardIndex)}
              className="group pixel-box pixel-studs paper-grain relative flex flex-col gap-3 overflow-visible p-6 sm:p-7 transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#1E3A2F]"
            >
              {/* Sequential particles emerging from right side of top-left icon badge (z-0 < z-10) */}
              {burstId
                ? paths.map((p, idx) =>
                    isDark ? (
                      <span
                        key={`${burstId}-${idx}`}
                        aria-hidden="true"
                        className="animate-card-firefly-burst pointer-events-none absolute top-10 left-14 z-0 block bg-[#FACC15] shadow-[0_0_8px_2px_rgba(254,240,138,0.85)]"
                        style={
                          {
                            width: `${p.size}px`,
                            height: `${p.size}px`,
                            animationDelay: `${p.delay}ms`,
                            "--tx": `${p.tx}px`,
                            "--ty": `${p.ty}px`,
                          } as React.CSSProperties
                        }
                      />
                    ) : (
                      <div
                        key={`${burstId}-${idx}`}
                        aria-hidden="true"
                        className="animate-card-bird-burst pointer-events-none absolute top-10 left-14 z-0 drop-shadow-[1px_1px_0_#F6F3E7]"
                        style={
                          {
                            animationDelay: `${p.delay}ms`,
                            "--tx": `${p.tx}px`,
                            "--ty": `${p.ty}px`,
                          } as React.CSSProperties
                        }
                      >
                        <div style={{ transform: `scale(${p.scale})` }}>
                          <PixelBird />
                        </div>
                      </div>
                    )
                  )
                : null}

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center border-[3px] border-ink bg-pine text-white shadow-[3px_3px_0_0_#12302B]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink/75">
                  {item.tag}
                </span>
              </div>
              <h3 className="relative z-10 font-pixel text-xl font-bold text-ink">
                {item.title}
              </h3>
              <p className="trust-body relative z-10 text-xs leading-relaxed sm:text-sm">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Compact Ephemeral Job Pipeline Strip */}
      <div className="pixel-box paper-grain mt-2 p-4 sm:mt-0 sm:p-5">
        <p className="mb-3 text-center text-[11px] font-bold uppercase tracking-widest text-ink/80">
          How Every Request Flows
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="flex items-center gap-2.5 border-2 border-ink bg-sage/35 px-3.5 py-2.5"
            >
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center border-2 border-ink bg-pine font-pixel text-sm font-bold text-white">
                {item.step}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-pixel text-base font-bold text-ink">
                  {item.label}
                </p>
                <p className="truncate text-[11px] text-ink/80">{item.detail}</p>
              </div>
              {idx < PIPELINE_STEPS.length - 1 && (
                <ArrowRight
                  className="hidden h-4 w-4 shrink-0 text-ink/65 lg:block"
                  aria-hidden="true"
                />
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
