"use client";

import { PixelMoonIcon, PixelSunIcon } from "@/components/pixel-art";
import { useTheme } from "@/components/theme-context";

export function ThemeToggle({ className = "" }: { className?: string }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to day mode" : "Switch to night mode"}
      title={isDark ? "Switch to Day Mode" : "Switch to Night Mode"}
      className={`pixel-btn inline-flex h-8 w-8 cursor-pointer items-center justify-center bg-cream text-ink hover:bg-amber-soft sm:h-10 sm:w-10 ${className}`}
    >
      {isDark ? <PixelSunIcon /> : <PixelMoonIcon />}
    </button>
  );
}

export function HeroSkyThemeTrigger() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to day sky" : "Switch to night sky"}
      title={isDark ? "Switch to Day Mode" : "Switch to Night Mode"}
      className="absolute top-3 right-3 z-20 hidden cursor-pointer items-center justify-center rounded-[2px] border-2 border-ink/50 bg-cream/75 p-1.5 opacity-80 transition-opacity hover:opacity-100 sm:inline-flex md:top-5 md:right-6"
    >
      {isDark ? <PixelSunIcon /> : <PixelMoonIcon />}
    </button>
  );
}
