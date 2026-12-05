import React from "react";

export function DocGroveLogo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg
        width="32"
        height="32"
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Document base with folded corner */}
        <rect x="2" y="1" width="9" height="14" fill="#F6F3E7" />
        <rect x="11" y="4" width="3" height="11" fill="#F6F3E7" />
        {/* Folded corner */}
        <rect x="11" y="1" width="1" height="3" fill="#12302B" />
        <rect x="12" y="2" width="1" height="2" fill="#CDE0D8" />
        <rect x="13" y="3" width="1" height="1" fill="#12302B" />
        {/* Document ink outline */}
        <rect x="1" y="0" width="10" height="1" fill="#12302B" />
        <rect x="1" y="15" width="13" height="1" fill="#12302B" />
        <rect x="1" y="1" width="1" height="14" fill="#12302B" />
        <rect x="14" y="4" width="1" height="11" fill="#12302B" />
        <rect x="11" y="3" width="3" height="1" fill="#12302B" />
        {/* Small pixel pine inside document */}
        <rect x="7" y="4" width="2" height="2" fill="#5F8F76" />
        <rect x="6" y="6" width="4" height="2" fill="#5F8F76" />
        <rect x="5" y="8" width="6" height="2" fill="#5F8F76" />
        <rect x="4" y="10" width="8" height="2" fill="#466F59" />
        <rect x="7" y="12" width="2" height="2" fill="#7A4E3A" />
      </svg>
      <span className="font-pixel text-2xl font-bold tracking-tight text-ink">
        DocGrove
      </span>
    </span>
  );
}

export function PixelCloud({ className = "" }: { className?: string }) {
  return (
    <svg
      width="116"
      height="48"
      viewBox="0 0 24 10"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="6" y="1" width="8" height="2" fill="#F6F3E7" />
      <rect x="3" y="3" width="16" height="2" fill="#F6F3E7" />
      <rect x="1" y="5" width="22" height="3" fill="#F6F3E7" />
      <rect x="2" y="8" width="20" height="1" fill="#DDEBE4" />
    </svg>
  );
}

export function PixelBird({ className = "" }: { className?: string }) {
  return (
    <svg
      width="20"
      height="10"
      viewBox="0 0 10 5"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={`animate-bird-flap ${className}`}
    >
      <rect x="0" y="1" width="2" height="1" fill="#12302B" />
      <rect x="2" y="2" width="2" height="1" fill="#12302B" />
      <rect x="4" y="3" width="2" height="1" fill="#12302B" />
      <rect x="6" y="2" width="2" height="1" fill="#12302B" />
      <rect x="8" y="1" width="2" height="1" fill="#12302B" />
    </svg>
  );
}

export function PixelWildflower({
  variant = "coral",
  className = "",
}: {
  variant?: "coral" | "cream" | "amber";
  className?: string;
}) {
  const petalColor =
    variant === "coral"
      ? "#C0403B"
      : variant === "amber"
        ? "#E9A83B"
        : "#F6F3E7";
  const centerColor = variant === "cream" ? "#E9A83B" : "#F6F3E7";

  return (
    <svg
      width="18"
      height="22"
      viewBox="0 0 9 11"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Petals */}
      <rect x="3" y="0" width="3" height="2" fill={petalColor} />
      <rect x="1" y="2" width="2" height="3" fill={petalColor} />
      <rect x="6" y="2" width="2" height="3" fill={petalColor} />
      <rect x="3" y="5" width="3" height="1" fill={petalColor} />
      {/* Center */}
      <rect x="3" y="2" width="3" height="3" fill={centerColor} />
      {/* Stem & leaves */}
      <rect x="4" y="6" width="1" height="5" fill="#12302B" />
      <rect x="2" y="8" width="2" height="1" fill="#5F8F76" />
      <rect x="5" y="9" width="2" height="1" fill="#5F8F76" />
    </svg>
  );
}

export function VoxelPine({
  className = "",
  size = "lg",
}: {
  className?: string;
  size?: "sm" | "lg";
}) {
  const px = size === "lg" ? 96 : 56;
  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 24 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Top tier */}
      <rect x="11" y="1" width="2" height="2" fill="#12302B" />
      <rect x="10" y="3" width="4" height="2" fill="#5F8F76" />
      <rect x="9" y="5" width="6" height="2" fill="#5F8F76" />
      <rect x="13" y="3" width="1" height="4" fill="#49735E" />
      {/* Mid tier */}
      <rect x="7" y="7" width="10" height="3" fill="#5F8F76" />
      <rect x="14" y="7" width="3" height="3" fill="#49735E" />
      <rect x="6" y="10" width="12" height="2" fill="#5F8F76" />
      <rect x="15" y="10" width="3" height="2" fill="#49735E" />
      {/* Bottom tier */}
      <rect x="4" y="12" width="16" height="3" fill="#5F8F76" />
      <rect x="16" y="12" width="4" height="3" fill="#49735E" />
      <rect x="3" y="15" width="18" height="2" fill="#49735E" />
      {/* Trunk */}
      <rect x="10" y="17" width="4" height="5" fill="#7A4E3A" />
      <rect x="12" y="17" width="2" height="5" fill="#5B392A" />
      {/* Ground shadow */}
      <rect x="6" y="22" width="12" height="1" fill="#12302B" />
    </svg>
  );
}

export function PixelSapling({ className = "" }: { className?: string }) {
  return (
    <svg
      width="44"
      height="44"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Leaves */}
      <rect x="4" y="4" width="3" height="3" fill="#5F8F76" />
      <rect x="9" y="3" width="3" height="3" fill="#5F8F76" />
      <rect x="5" y="5" width="2" height="2" fill="#73A88C" />
      <rect x="9" y="4" width="2" height="2" fill="#73A88C" />
      {/* Stem */}
      <rect x="7" y="6" width="2" height="7" fill="#7A4E3A" />
      {/* Pot / soil */}
      <rect x="5" y="13" width="6" height="2" fill="#12302B" />
    </svg>
  );
}

export function PixelRobotPress({
  isWorking = false,
  className = "",
}: {
  isWorking?: boolean;
  className?: string;
}) {
  return (
    <svg
      width="112"
      height="96"
      viewBox="0 0 28 24"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Press frame */}
      <rect x="14" y="4" width="12" height="2" fill="#12302B" />
      <rect x="24" y="6" width="2" height="15" fill="#12302B" />
      <rect x="14" y="20" width="12" height="2" fill="#12302B" />
      {/* Press plate (animates when working) */}
      <g className={isWorking ? "animate-press-bounce" : ""}>
        <rect x="19" y="6" width="2" height="4" fill="#5F8F76" />
        <rect x="15" y="10" width="9" height="2" fill="#EC625C" />
        <rect x="15" y="12" width="9" height="1" fill="#12302B" />
      </g>
      {/* Paper stack inside press */}
      <rect x="16" y="16" width="7" height="4" fill="#F6F3E7" />
      <rect x="16" y="17" width="7" height="1" fill="#CDE0D8" />

      {/* Robot mascot on the left operating lever */}
      {/* Antenna */}
      <rect x="6" y="4" width="1" height="2" fill="#12302B" />
      <rect x="5" y="3" width="3" height="1" fill="#EC625C" />
      {/* Head */}
      <rect x="3" y="6" width="7" height="5" fill="#F6F3E7" />
      <rect x="2" y="6" width="1" height="5" fill="#12302B" />
      <rect x="10" y="6" width="1" height="5" fill="#12302B" />
      <rect x="3" y="5" width="7" height="1" fill="#12302B" />
      {/* Eyes */}
      <rect x="4" y="8" width="2" height="2" fill="#12302B" />
      <rect x="7" y="8" width="2" height="2" fill="#12302B" />
      {/* Body */}
      <rect x="3" y="11" width="7" height="7" fill="#5F8F76" />
      <rect x="2" y="11" width="1" height="7" fill="#12302B" />
      <rect x="10" y="11" width="1" height="7" fill="#12302B" />
      <rect x="5" y="13" width="3" height="3" fill="#EC625C" />
      {/* Arm reaching to press */}
      <rect x="10" y="13" width="5" height="2" fill="#12302B" />
      {/* Feet */}
      <rect x="3" y="18" width="3" height="3" fill="#12302B" />
      <rect x="7" y="18" width="3" height="3" fill="#12302B" />
    </svg>
  );
}

export function PixelWaterStrip({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`w-full overflow-hidden border-t-[3px] border-ink bg-[#8AB8AF] ${className}`}
    >
      <div className="h-3 w-full bg-[#A8CFC6] border-b-[3px] border-ink/30" />
      <div className="flex gap-8 px-4 py-1.5 opacity-60">
        <span className="inline-block h-1 w-10 bg-cream" />
        <span className="inline-block h-1 w-6 bg-cream" />
        <span className="inline-block h-1 w-14 bg-cream" />
        <span className="inline-block h-1 w-8 bg-cream" />
        <span className="inline-block h-1 w-12 bg-cream hidden sm:inline-block" />
        <span className="inline-block h-1 w-8 bg-cream hidden md:inline-block" />
      </div>
    </div>
  );
}

export function PixelPaperStack({
  variant = "tall",
  className = "",
}: {
  variant?: "tall" | "compact";
  className?: string;
}) {
  const isTall = variant === "tall";
  const sheets = isTall ? [0, 3, 6, 9, 12] : [9, 12];

  return (
    <svg
      width="64"
      height="64"
      viewBox="0 0 20 20"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Ground shadow */}
      <rect x="3" y="17" width="14" height="2" fill="#12302B" opacity="0.2" />
      {sheets.map((yOffset, idx) => (
        <g key={yOffset}>
          {/* Sheet ink border */}
          <rect x="3" y={yOffset + 1} width="14" height="4" fill="#12302B" />
          {/* Sheet face */}
          <rect
            x="4"
            y={yOffset + 2}
            width="12"
            height="2"
            fill={idx === 0 ? "#F6F3E7" : "#DDEBE4"}
          />
          {/* Subtle text lines on top sheet */}
          {idx === 0 && (
            <>
              <rect x="5" y={yOffset + 2} width="5" height="1" fill="#5F8F76" />
              <rect x="11" y={yOffset + 2} width="4" height="1" fill="#EC625C" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

export function PixelDocStack({ className = "" }: { className?: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="2" y="2" width="10" height="12" fill="#12302B" />
      <rect x="3" y="3" width="8" height="10" fill="#DDEBE4" />
      <rect x="4" y="4" width="10" height="11" fill="#12302B" />
      <rect x="5" y="5" width="8" height="9" fill="#F6F3E7" />
      <rect x="6" y="7" width="6" height="1" fill="#5F8F76" />
      <rect x="6" y="9" width="6" height="1" fill="#12302B" />
      <rect x="6" y="11" width="4" height="1" fill="#12302B" />
    </svg>
  );
}

export function PixelSproutStar({ className = "" }: { className?: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="7" y="1" width="2" height="3" fill="#12302B" />
      <rect x="7" y="2" width="2" height="2" fill="#E9A83B" />
      <rect x="3" y="5" width="4" height="3" fill="#12302B" />
      <rect x="4" y="6" width="2" height="1" fill="#5F8F76" />
      <rect x="9" y="4" width="4" height="3" fill="#12302B" />
      <rect x="10" y="5" width="2" height="1" fill="#5F8F76" />
      <rect x="7" y="6" width="2" height="7" fill="#12302B" />
      <rect x="5" y="13" width="6" height="2" fill="#12302B" />
    </svg>
  );
}

export function PixelSingleSheet({ className = "" }: { className?: string }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="4" y="2" width="8" height="12" fill="#12302B" />
      <rect x="5" y="3" width="6" height="10" fill="#F6F3E7" />
      <rect x="9" y="3" width="2" height="2" fill="#EC625C" />
      <rect x="6" y="6" width="4" height="1" fill="#12302B" />
      <rect x="6" y="8" width="4" height="1" fill="#12302B" />
      <rect x="6" y="10" width="3" height="1" fill="#C0403B" />
    </svg>
  );
}
