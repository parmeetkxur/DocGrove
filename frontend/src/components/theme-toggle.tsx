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
