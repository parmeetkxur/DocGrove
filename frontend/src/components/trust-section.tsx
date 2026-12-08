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

interface HoverParticle {
  id: number;
  cardIndex: number;
  kind: "bird" | "firefly";
  x: number;
  y: number;
  tx: number;
  ty: number;
  size: number;
  delay: number;
}

export function TrustSection() {
  const { theme } = useTheme();
  const [particles, setParticles] = useState<HoverParticle[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, []);

  const clearCardParticles = useCallback((cardIndex: number) => {
    setParticles((prev) => prev.filter((p) => p.cardIndex !== cardIndex));
  }, []);

  const spawnCardParticles = useCallback(
    (cardIndex: number) => {
      if (
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
      ) {
        return;
      }

      const isDark = theme === "dark";
      const count = isDark ? 5 : 3;
      const spawned: HoverParticle[] = Array.from({ length: count }, (_, idx) => {
        const id = nextIdRef.current++;
        if (isDark) {
          return {
            id,
            cardIndex,
            kind: "firefly",
            x: 20 + idx * 16,
            y: 20 + (idx % 3) * 24,
            tx: (idx % 2 === 0 ? 1 : -1) * (18 + idx * 7),
            ty: -(22 + idx * 8),
            size: idx % 2 === 0 ? 3 : 2,
            delay: idx * 70,
          };
        }
        return {
          id,
          cardIndex,
          kind: "bird",
          x: 22 + idx * 20,
          y: 24 + idx * 14,
          tx: 52 + idx * 18,
          ty: -(36 + idx * 14),
          size: 1,
          delay: idx * 90,
        };
      });

      setParticles((prev) => [
        ...prev.filter((p) => p.cardIndex !== cardIndex),
        ...spawned,
      ]);

      const cleanupMs = isDark ? 1750 : 1500;
      const timerId = window.setTimeout(() => {
        const ids = new Set(spawned.map((s) => s.id));
        setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
      }, cleanupMs);
      timersRef.current.push(timerId);
    },
    [theme]
  );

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
          const cardParticles = particles.filter(
            (p) => p.cardIndex === cardIndex
          );
          return (
            <div
              key={item.title}
              onMouseEnter={() => spawnCardParticles(cardIndex)}
              onMouseLeave={() => clearCardParticles(cardIndex)}
              className="group pixel-box pixel-studs paper-grain relative flex flex-col gap-3 overflow-visible p-6 sm:p-7 transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#1E3A2F]"
            >
              {/* Theme-aware hover particles: crisp birds (light) / fireflies (dark) */}
              {cardParticles.map((p) =>
                p.kind === "bird" ? (
                  <div
                    key={p.id}
                    aria-hidden="true"
                    className="animate-card-bird-burst pointer-events-none absolute z-30 drop-shadow-[1px_1px_0_#F6F3E7]"
                    style={
                      {
                        left: `${p.x}%`,
                        top: `${p.y}%`,
                        animationDelay: `${p.delay}ms`,
                        "--tx": `${p.tx}px`,
                        "--ty": `${p.ty}px`,
                      } as React.CSSProperties
                    }
                  >
                    <PixelBird className="scale-90" />
                  </div>
                ) : (
                  <span
                    key={p.id}
                    aria-hidden="true"
                    className="animate-card-firefly-burst pointer-events-none absolute z-30 block bg-[#FACC15] shadow-[0_0_8px_2px_rgba(254,240,138,0.85)]"
                    style={
                      {
                        left: `${p.x}%`,
                        top: `${p.y}%`,
                        width: `${p.size}px`,
                        height: `${p.size}px`,
                        animationDelay: `${p.delay}ms`,
                        "--tx": `${p.tx}px`,
                        "--ty": `${p.ty}px`,
                      } as React.CSSProperties
                    }
                  />
                )
              )}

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
