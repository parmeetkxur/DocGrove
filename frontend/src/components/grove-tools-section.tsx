"use client";

import { useSyncExternalStore } from "react";
import { Sprout, Check } from "lucide-react";
import posthog from "posthog-js";
import { PixelSapling, VoxelPine } from "@/components/pixel-art";
import { ActiveTool, useActiveTool } from "@/components/tool-context";

const AVAILABLE_TOOLS: ReadonlyArray<{ id: ActiveTool; title: string }> = [
  { id: "compress", title: "Compress PDF" },
  { id: "pdf-to-word", title: "PDF to Word" },
  { id: "word-to-pdf", title: "Word to PDF" },
  { id: "merge", title: "Merge" },
  { id: "split", title: "Split" },
  { id: "pdf-to-jpg", title: "PDF to JPG" },
  { id: "img-to-pdf", title: "Img to PDF" },
  { id: "strip-metadata", title: "Strip Metadata" },
];

const UPCOMING_TOOLS: readonly string[] = [];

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
  const { setActiveTool } = useActiveTool();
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
      aria-labelledby="tools-heading"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-4 sm:px-6 sm:py-5"
    >
      <div className="mb-5 text-center">
        <span className="inline-block border-[3px] border-ink bg-pine px-3 py-0.5 text-xs font-bold uppercase tracking-wider text-white shadow-[3px_3px_0_0_#12302B]">
          The Grove
        </span>
        <h2
          id="tools-heading"
          className="mt-2 font-pixel text-2xl font-bold text-ink sm:text-3xl"
        >
          A Growing Toolkit of Trees
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
        {/* Available tools: full-grown pines */}
        {AVAILABLE_TOOLS.map((tool) => (
          <a
            key={tool.id}
            href="#top"
            onClick={() => {
              posthog.capture("tool_selected", {
                tool: tool.id,
                source: "tool_grid",
              });
              setActiveTool(tool.id);
            }}
            className="pixel-box paper-grain flex flex-col items-center p-4 text-center transition-transform duration-100 hover:-translate-y-1 focus-visible:outline-[3px] focus-visible:outline-ink sm:p-5"
          >
            <div className="my-1 flex h-11 w-11 items-center justify-center">
              <VoxelPine size="sm" className="h-11 w-11" />
            </div>
            <h3 className="mt-1 font-pixel text-xl font-bold text-ink">
              {tool.title}
            </h3>
            <span className="pixel-btn mt-3 inline-flex w-full items-center justify-center bg-pine px-3 py-1.5 text-xs font-bold text-white">
              Use Tool →
            </span>
          </a>
        ))}

        {/* Interactive Sapling Cards: upvote what ships next */}
        {UPCOMING_TOOLS.map((tool) => {
          const isVoted = votedTools.includes(tool);
          return (
            <div
              key={tool}
              className={`pixel-box paper-grain flex flex-col items-center p-4 text-center transition-colors sm:p-5 ${
                isVoted ? "bg-amber-soft/35" : ""
              }`}
            >
              <PixelSapling className="my-1" />
              <h3 className="mt-1 font-pixel text-xl font-bold text-ink">
                {tool}
              </h3>

              <button
                type="button"
                aria-pressed={isVoted}
                onClick={() => toggleVote(tool)}
                className={`pixel-btn mt-3 inline-flex w-full cursor-pointer items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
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
