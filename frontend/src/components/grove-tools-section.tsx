"use client";

import { useSyncExternalStore } from "react";
import { Sprout, Check } from "lucide-react";
import { PixelSapling, VoxelPine } from "@/components/pixel-art";

const UPCOMING_TOOLS = [
  "PDF to Word",
  "Word to PDF",
  "Merge",
  "Split",
  "PDF to JPG",
  "JPG to PDF",
] as const;

const STORAGE_KEY = "docgrove-sprout-votes";
const VOTE_EVENT = "docgrove-sprout-votes-change";
const EMPTY_VOTES = "[]";

function subscribeVotes(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(VOTE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(VOTE_EVENT, callback);
  };
}

function getVotesSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? EMPTY_VOTES;
  } catch {
    return EMPTY_VOTES;
  }
}

function getServerSnapshot(): string {
  return EMPTY_VOTES;
}

function parseVotes(raw: string): string[] {
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === "string")
      : [];
  } catch {
    return [];
  }
}

export function GroveToolsSection() {
  const rawVotes = useSyncExternalStore(
    subscribeVotes,
    getVotesSnapshot,
    getServerSnapshot
  );
  const votedTools = parseVotes(rawVotes);

  const toggleVote = (tool: string) => {
    const next = votedTools.includes(tool)
      ? votedTools.filter((t) => t !== tool)
      : [...votedTools, tool];
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(VOTE_EVENT));
    } catch {
      // Ignore storage quota / privacy mode errors
    }
  };

  return (
    <section
      id="tools"
      aria-labelledby="tools-heading"
      className="mx-auto w-full max-w-6xl scroll-mt-[67px] px-4 py-5 sm:px-6 sm:py-6"
    >
      <div className="mb-4 text-center">
        <span className="inline-block border-[3px] border-ink bg-pine px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-white shadow-[3px_3px_0_0_#12302B]">
          The Grove
        </span>
        <h2
          id="tools-heading"
          className="mt-2 font-pixel text-2xl font-bold text-ink sm:text-3xl"
        >
          A Growing Toolkit of Trees
        </h2>
        <p className="mx-auto mt-1 max-w-xl text-xs text-ink/85 sm:text-sm">
          Our vision:{" "}
          <span className="font-bold">
            Compress, convert and manage your documents.
          </span>{" "}
          Vote on which sapling should sprout next.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4 lg:gap-4">
        {/* Available tool: full-grown pine */}
        <a
          href="#compress"
          className="pixel-box paper-grain flex flex-col items-center p-3.5 text-center transition-transform duration-100 hover:-translate-y-1 focus-visible:outline-[3px] focus-visible:outline-ink sm:col-span-2 lg:col-span-1"
        >
          <span className="mb-1 inline-block border-2 border-ink bg-pine px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
            Available
          </span>
          <VoxelPine size="sm" className="my-1" />
          <h3 className="font-pixel text-xl font-bold text-ink">
            Compress PDF
          </h3>
          <p className="mt-0.5 text-[11px] text-ink/80">
            Shrink PDF size with Ghostscript.
          </p>
        </a>

        {/* Interactive Sapling Cards: upvote what ships next */}
        {UPCOMING_TOOLS.map((tool) => {
          const isVoted = votedTools.includes(tool);
          return (
            <div
              key={tool}
              className={`pixel-box paper-grain flex flex-col items-center p-3.5 text-center transition-colors ${
                isVoted ? "bg-amber-soft/35" : ""
              }`}
            >
              <PixelSapling className="my-1 scale-90" />
              <h3 className="font-pixel text-lg font-bold text-ink">{tool}</h3>
              <p className="mt-0.5 text-[11px] text-ink/75">
                Sprouting in a future release.
              </p>

              <button
                type="button"
                aria-pressed={isVoted}
                onClick={() => toggleVote(tool)}
                className={`pixel-btn mt-2.5 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 px-3 py-1 text-xs font-bold ${
                  isVoted
                    ? "bg-amber text-ink"
                    : "bg-cream text-ink hover:bg-sage/60"
                }`}
              >
                {isVoted ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Sprout Next ✓
                  </>
                ) : (
                  <>
                    <Sprout className="h-3.5 w-3.5 text-pine" aria-hidden="true" />
                    Sprout Next
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
