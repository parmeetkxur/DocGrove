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
      <div className="px-4 py-1.5">
        <div
          className="h-1 w-full opacity-60"
          style={{
            backgroundImage:
              "repeating-linear-gradient(90deg, #F6F3E7 0px, #F6F3E7 40px, transparent 40px, transparent 72px, #F6F3E7 72px, #F6F3E7 96px, transparent 96px, transparent 128px, #F6F3E7 128px, #F6F3E7 184px, transparent 184px, transparent 216px)",
          }}
        />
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

export function PixelSunIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {/* Rays */}
      <rect x="7" y="1" width="2" height="2" fill="#E9A83B" />
      <rect x="7" y="13" width="2" height="2" fill="#E9A83B" />
      <rect x="1" y="7" width="2" height="2" fill="#E9A83B" />
      <rect x="13" y="7" width="2" height="2" fill="#E9A83B" />
      <rect x="3" y="3" width="2" height="2" fill="#F59E0B" />
      <rect x="11" y="3" width="2" height="2" fill="#F59E0B" />
      <rect x="3" y="11" width="2" height="2" fill="#F59E0B" />
      <rect x="11" y="11" width="2" height="2" fill="#F59E0B" />
      {/* Sun core */}
      <rect x="5" y="4" width="6" height="8" fill="#F59E0B" />
      <rect x="4" y="5" width="8" height="6" fill="#F59E0B" />
      <rect x="6" y="6" width="4" height="4" fill="#FDE68A" />
    </svg>
  );
}

export function PixelMoonIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 16 16"
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      <rect x="6" y="2" width="5" height="2" fill="#1A2628" />
      <rect x="4" y="4" width="4" height="2" fill="#1A2628" />
      <rect x="3" y="6" width="4" height="4" fill="#1A2628" />
      <rect x="4" y="10" width="4" height="2" fill="#1A2628" />
      <rect x="6" y="12" width="5" height="2" fill="#1A2628" />
      <rect x="11" y="11" width="2" height="2" fill="#2E4347" />
      {/* Tiny pixel star */}
      <rect x="12" y="4" width="2" height="2" fill="#1A2628" />
    </svg>
  );
}

export function PixelNightMoon() {
  return (
    <div
      aria-hidden="true"
      className="night-layer pointer-events-none absolute top-5 right-6 z-0 sm:top-8 sm:right-14"
    >
      <svg
        width="32"
        height="32"
        viewBox="0 0 16 16"
        shapeRendering="crispEdges"
        className="overflow-visible"
      >
        {/* Stepped pixel outer glow */}
        <rect x="5" y="0" width="6" height="1" fill="#F6F3EB" opacity="0.14" />
        <rect x="3" y="1" width="10" height="1" fill="#F6F3EB" opacity="0.14" />
        <rect x="1" y="3" width="2" height="10" fill="#F6F3EB" opacity="0.14" />
        <rect x="3" y="14" width="10" height="1" fill="#F6F3EB" opacity="0.14" />
        <rect x="5" y="15" width="6" height="1" fill="#F6F3EB" opacity="0.14" />
        {/* Crescent moon body */}
        <rect x="6" y="2" width="5" height="2" fill="#F6F3EB" />
        <rect x="4" y="4" width="4" height="2" fill="#F6F3EB" />
        <rect x="3" y="6" width="4" height="4" fill="#F6F3EB" />
        <rect x="4" y="10" width="4" height="2" fill="#F6F3EB" />
        <rect x="6" y="12" width="5" height="2" fill="#F6F3EB" />
        <rect x="11" y="11" width="2" height="2" fill="#EAE6DC" />
      </svg>
    </div>
  );
}

export function PixelLantern({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`relative flex flex-col items-center ${className}`}
    >
      <svg
        width="40"
        height="72"
        viewBox="0 0 20 36"
        shapeRendering="crispEdges"
        className="relative z-10 overflow-visible"
      >
        {/* Stepped concentric pixel-art amber halos */}
        <g className="lantern-pixel-halo">
          {/* Outer pixel halo */}
          <rect x="5" y="1" width="10" height="1" fill="#F59E0B" opacity="0.14" />
          <rect x="3" y="2" width="14" height="1" fill="#F59E0B" opacity="0.14" />
          <rect x="1" y="3" width="18" height="10" fill="#F59E0B" opacity="0.12" />
          <rect x="3" y="13" width="14" height="1" fill="#F59E0B" opacity="0.14" />
          <rect x="5" y="14" width="10" height="1" fill="#F59E0B" opacity="0.14" />
          {/* Inner pixel halo */}
          <rect x="5" y="3" width="10" height="9" fill="#FDE68A" opacity="0.22" />
          <rect x="4" y="5" width="12" height="5" fill="#FDE68A" opacity="0.22" />
        </g>

        {/* Cap & ring */}
        <rect x="9" y="2" width="2" height="1" fill="#2E4347" />
        <rect x="7" y="3" width="6" height="2" fill="#0B1314" />
        <rect x="6" y="5" width="8" height="1" fill="#2E4347" />
        {/* Lantern glass frame */}
        <rect x="6" y="6" width="1" height="7" fill="#0B1314" />
        <rect x="13" y="6" width="1" height="7" fill="#0B1314" />
        <rect x="7" y="6" width="6" height="7" fill="#78350F" opacity="0.6" />
        {/* 2-frame flickering pixel flame */}
        <g className="animate-lantern-flicker">
          <rect x="8" y="7" width="4" height="5" fill="#F59E0B" />
          <rect x="9" y="8" width="2" height="3" fill="#FDE68A" />
          <rect x="9" y="7" width="2" height="1" fill="#FEF3C7" />
        </g>
        {/* Lantern base */}
        <rect x="6" y="13" width="8" height="1" fill="#2E4347" />
        <rect x="7" y="14" width="6" height="1" fill="#0B1314" />
        {/* Wooden post (~20px tall) anchored to grass */}
        <rect x="8" y="15" width="4" height="1" fill="#2E4347" />
        <rect x="9" y="16" width="2" height="18" fill="#5A3A29" />
        <rect x="10" y="16" width="1" height="18" fill="#3B251A" />
        <rect x="8" y="34" width="4" height="2" fill="#1C2E28" />
      </svg>
    </div>
  );
}

const STARS: ReadonlyArray<{
  top: string;
  left: string;
  kind: "dot" | "cross";
  delay: string;
  opacity: string;
}> = [
  { top: "6%", left: "6%", kind: "dot", delay: "0s", opacity: "opacity-80" },
  { top: "14%", left: "11%", kind: "cross", delay: "0.7s", opacity: "opacity-85" },
  { top: "9%", left: "19%", kind: "dot", delay: "1.4s", opacity: "opacity-65" },
  { top: "21%", left: "15%", kind: "dot", delay: "2.1s", opacity: "opacity-60" },
  { top: "7%", left: "28%", kind: "dot", delay: "0.4s", opacity: "opacity-75" },
  { top: "17%", left: "26%", kind: "cross", delay: "1.8s", opacity: "opacity-75" },
  { top: "11%", left: "36%", kind: "dot", delay: "1.1s", opacity: "opacity-70" },
  { top: "5%", left: "44%", kind: "dot", delay: "2.6s", opacity: "opacity-65" },
  { top: "15%", left: "49%", kind: "dot", delay: "0.9s", opacity: "opacity-60" },
  { top: "8%", left: "56%", kind: "cross", delay: "1.6s", opacity: "opacity-85" },
  { top: "19%", left: "61%", kind: "dot", delay: "0.2s", opacity: "opacity-70" },
  { top: "12%", left: "67%", kind: "dot", delay: "2.3s", opacity: "opacity-75" },
  { top: "6%", left: "73%", kind: "dot", delay: "1.3s", opacity: "opacity-80" },
  { top: "22%", left: "71%", kind: "dot", delay: "0.5s", opacity: "opacity-55" },
  { top: "15%", left: "80%", kind: "cross", delay: "2.0s", opacity: "opacity-85" },
  { top: "8%", left: "87%", kind: "dot", delay: "0.8s", opacity: "opacity-70" },
  { top: "25%", left: "92%", kind: "dot", delay: "1.5s", opacity: "opacity-65" },
  { top: "27%", left: "8%", kind: "dot", delay: "2.4s", opacity: "opacity-55" },
  { top: "24%", left: "39%", kind: "dot", delay: "1.0s", opacity: "opacity-55" },
  { top: "28%", left: "64%", kind: "dot", delay: "1.9s", opacity: "opacity-55" },
  { top: "18%", left: "94%", kind: "dot", delay: "0.3s", opacity: "opacity-70" },
  { top: "11%", left: "93%", kind: "dot", delay: "2.7s", opacity: "opacity-60" },
];

export function PixelStars() {
  return (
    <div aria-hidden="true" className="night-layer pointer-events-none absolute inset-0">
      {STARS.map((star, idx) =>
        star.kind === "cross" ? (
          <svg
            key={idx}
            width="6"
            height="6"
            viewBox="0 0 3 3"
            shapeRendering="crispEdges"
            className={`animate-star-twinkle absolute ${star.opacity}`}
            style={{ top: star.top, left: star.left, animationDelay: star.delay }}
          >
            <rect x="1" y="0" width="1" height="3" fill="#EAE6DC" />
            <rect x="0" y="1" width="3" height="1" fill="#EAE6DC" />
          </svg>
        ) : (
          <span
            key={idx}
            className={`animate-star-twinkle absolute block h-[2px] w-[2px] bg-[#EAE6DC] ${star.opacity}`}
            style={{
              top: star.top,
              left: star.left,
              animationDelay: star.delay,
            }}
          />
        )
      )}
    </div>
  );
}

const FIREFLIES: ReadonlyArray<{
  top: string;
  left: string;
  size: number;
  delay: string;
}> = [
  { top: "62%", left: "9%", size: 3, delay: "0s" },
  { top: "74%", left: "14%", size: 2, delay: "1.2s" },
  { top: "54%", left: "21%", size: 3, delay: "2.1s" },
  { top: "82%", left: "25%", size: 2, delay: "0.6s" },
  { top: "30%", left: "34%", size: 2, delay: "1.7s" },
  { top: "26%", left: "68%", size: 2, delay: "0.9s" },
  { top: "58%", left: "78%", size: 3, delay: "2.4s" },
  { top: "76%", left: "84%", size: 2, delay: "0.4s" },
  { top: "66%", left: "91%", size: 3, delay: "1.5s" },
];

export function PixelFireflies() {
  return (
    <div aria-hidden="true" className="night-layer pointer-events-none absolute inset-0 z-20">
      {FIREFLIES.map((ff, idx) => (
        <span
          key={idx}
          className="animate-firefly absolute block bg-[#FACC15] shadow-[0_0_6px_2px_rgba(250,204,21,0.75)]"
          style={{
            top: ff.top,
            left: ff.left,
            width: `${ff.size}px`,
            height: `${ff.size}px`,
            animationDelay: ff.delay,
          }}
        />
      ))}
    </div>
  );
}
