import { ShieldCheck, Trash2, LockKeyhole, Terminal } from "lucide-react";

const TRUST_ITEMS = [
  {
    icon: ShieldCheck,
    title: "Real Ghostscript Engine",
    description: (
      <>
        Every file is processed by Ghostscript with{" "}
        <span className="whitespace-nowrap font-bold">-dSAFER</span> enabled.
        No fake percentages or simulated compression.
      </>
    ),
  },
  {
    icon: Trash2,
    title: "Automatic File Deletion",
    description:
      "Uploaded and compressed PDFs live only in temporary disk storage and are deleted immediately after download, error, timeout, or disconnect.",
  },
  {
    icon: LockKeyhole,
    title: "No Accounts or Storage",
    description:
      "No sign-ups, no database, and no cloud buckets. Stale temporary files are also swept automatically on server startup.",
  },
];

export function TrustSection() {
  return (
    <section
      id="security"
      aria-labelledby="security-heading"
      className="mx-auto flex min-h-[calc(100dvh-76px)] w-full max-w-6xl scroll-mt-24 flex-col justify-center px-4 py-8 sm:px-6 [@media(max-height:650px)]:min-h-0"
    >
      <div className="mb-7 text-center">
        <span className="inline-block border-[3px] border-ink bg-cream px-3 py-1 text-xs font-bold uppercase tracking-wider shadow-[3px_3px_0_0_#12302B]">
          Privacy &amp; Safety
        </span>
        <h2
          id="security-heading"
          className="mt-3 font-pixel text-3xl font-bold text-ink sm:text-4xl"
        >
          Built for Temporary Processing
        </h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-ink/85">
          Your documents are compressed on the fly and never kept around.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {TRUST_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="pixel-box pixel-studs paper-grain flex flex-col gap-3 px-6 py-5"
            >
              <div className="inline-flex h-10 w-10 items-center justify-center border-[3px] border-ink bg-pine text-white shadow-[3px_3px_0_0_#12302B]">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-pixel text-xl font-bold text-ink">
                {item.title}
              </h3>
              <p className="text-xs leading-relaxed text-ink/85 sm:text-sm">
                {item.description}
              </p>
            </div>
          );
        })}
      </div>

      {/* Live Ghostscript Ephemeral Lifecycle Terminal */}
      <div className="mt-6 border-[3px] border-ink bg-ink text-cream shadow-[6px_6px_0_0_#12302B] rounded-[2px]">
        <div className="flex items-center justify-between border-b-2 border-pine/40 px-4 py-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-amber">
            <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ephemeral-job-lifecycle.sh</span>
          </div>
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="inline-block h-2.5 w-2.5 bg-coral" />
            <span className="inline-block h-2.5 w-2.5 bg-amber" />
            <span className="inline-block h-2.5 w-2.5 bg-pine" />
          </div>
        </div>
        <pre className="overflow-x-auto whitespace-pre px-4 py-3.5 font-mono text-xs leading-relaxed text-sage sm:text-sm">
          <code>
            <span className="text-amber">$</span> upload{" "}
            <span className="text-cream/70">-&gt;</span> /uploads/job-uuid.pdf{" "}
            <span className="text-pine"># verified %PDF- magic bytes</span>
            {"\n"}
            <span className="text-amber">$</span> gs -sDEVICE=pdfwrite -dSAFER
            -dPDFSETTINGS=/ebook -sOutputFile=out.pdf job-uuid.pdf{"\n"}
            <span className="text-amber">$</span> stream{" "}
            <span className="text-cream/70">-&gt;</span> 200 OK{" "}
            <span className="text-pine">
              # X-Original-Size &amp; X-Compressed-Size
            </span>
            {"\n"}
            <span className="text-amber">$</span> rm -f /uploads/job-uuid.pdf
            out.pdf{" "}
            <span className="text-coral">
              # auto-deleted on stream close, error, or abort
            </span>
          </code>
        </pre>
      </div>
    </section>
  );
}
