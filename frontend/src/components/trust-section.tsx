import { ShieldCheck, Trash2, LockKeyhole, ArrowRight } from "lucide-react";
import { PixelBird } from "@/components/pixel-art";

const PIPELINE_STEPS = [
  { step: "01", label: "UUID Upload", detail: "50 MB cap · .pdf" },
  { step: "02", label: "Magic Bytes", detail: "Checks %PDF-" },
  { step: "03", label: "Ghostscript", detail: "-dSAFER · 60s cap" },
  { step: "04", label: "Auto-Delete", detail: "Unlinked on close" },
];

const TRUST_ITEMS = [
  {
    icon: ShieldCheck,
    tag: "01 // SANDBOX",
    title: "Real Ghostscript Engine",
    description: (
      <>
        Every file is processed by Ghostscript with{" "}
        <span className="whitespace-nowrap font-semibold text-[#1E3A2F]">
          -dSAFER
        </span>{" "}
        enabled. No fake percentages or simulated compression.
      </>
    ),
  },
  {
    icon: Trash2,
    tag: "02 // EPHEMERAL",
    title: "Automatic File Deletion",
    description: (
      <>
        Uploaded and compressed PDFs live only in temporary disk storage and are{" "}
        <span className="font-semibold text-[#1E3A2F]">
          deleted immediately
        </span>{" "}
        after download, error, timeout, or disconnect.
      </>
    ),
  },
  {
    icon: LockKeyhole,
    tag: "03 // ZERO-LOG",
    title: "No Accounts or Storage",
    description: (
      <>
        <span className="font-semibold text-[#1E3A2F]">
          No sign-ups, no database
        </span>
        , and no cloud buckets. Stale temporary files are also swept
        automatically on server startup.
      </>
    ),
  },
];

export function TrustSection() {
  return (
    <section
      id="security"
      aria-labelledby="security-heading"
      className="mx-auto flex min-h-[calc(100dvh-67px)] w-full max-w-6xl scroll-mt-[67px] flex-col justify-center px-4 py-5 sm:px-6 sm:py-6 [@media(max-height:650px)]:min-h-0"
    >
      <div className="mb-5 text-center">
        <span className="inline-block border-[3px] border-ink bg-cream px-3 py-0.5 text-xs font-bold uppercase tracking-wider shadow-[3px_3px_0_0_#12302B]">
          Privacy &amp; Safety
        </span>
        <h2
          id="security-heading"
          className="mt-2 font-pixel text-3xl font-bold text-ink sm:text-4xl"
        >
          Built for Temporary Processing
        </h2>
        <p className="mx-auto mt-1.5 max-w-xl text-sm text-ink/85">
          Your documents are compressed on the fly and never kept around.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3 md:gap-5">
        {TRUST_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="group pixel-box pixel-studs paper-grain relative flex flex-col gap-2.5 overflow-hidden p-5 transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[6px_6px_0_0_#1E3A2F]"
            >
              {/* Small pixel birds that fly inside the box when hovered */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-10 left-16 opacity-0 animate-card-bird-1"
              >
                <PixelBird className="scale-75" />
              </div>
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-14 left-24 opacity-0 animate-card-bird-2"
              >
                <PixelBird className="scale-[0.6]" />
              </div>

              <div className="relative z-10 flex items-center justify-between gap-2">
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center border-[3px] border-ink bg-pine text-white shadow-[3px_3px_0_0_#12302B]">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="font-mono text-xs font-bold uppercase tracking-wider text-ink/60">
                  {item.tag}
                </span>
              </div>
              <h3 className="relative z-10 font-pixel text-xl font-bold text-ink">
                {item.title}
              </h3>
              <p className="relative z-10 text-xs leading-relaxed text-ink/85 sm:text-sm">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Compact Ephemeral Job Pipeline Strip */}
      <div className="pixel-box paper-grain mt-5 p-3.5 sm:p-4">
        <p className="mb-2 text-center text-[11px] font-bold uppercase tracking-widest text-ink/70">
          How Every Request Flows
        </p>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {PIPELINE_STEPS.map((item, idx) => (
            <div
              key={item.step}
              className="flex items-center gap-2.5 border-2 border-ink bg-sage/35 px-3 py-2"
            >
              <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center border-2 border-ink bg-pine font-pixel text-sm font-bold text-white">
                {item.step}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-pixel text-base font-bold text-ink">
                  {item.label}
                </p>
                <p className="truncate text-[11px] text-ink/75">{item.detail}</p>
              </div>
              {idx < PIPELINE_STEPS.length - 1 && (
                <ArrowRight
                  className="hidden h-4 w-4 shrink-0 text-ink/50 lg:block"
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
