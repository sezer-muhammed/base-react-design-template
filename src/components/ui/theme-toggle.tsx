"use client";

import { useSyncExternalStore } from "react";
import { Moon } from "lucide-react";
import { cn } from "@/lib/cn";
import { currentTheme, setTheme, subscribeTheme } from "@/lib/theme";

const isDark = () => currentTheme() === "dark";
const serverDark = () => false;

/**
 * Dark theme on or off; with no choice made the page follows the OS. The moon fills in while dark is on.
 * That fill is CSS (the `dark:` variant), so it is right before React hydrates; aria-pressed follows after
 * hydration, because the server cannot know the reader's theme.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const dark = useSyncExternalStore(subscribeTheme, isDark, serverDark);
  return (
    <button
      aria-label="Dark theme"
      aria-pressed={dark}
      className={cn(
        "inline-grid size-8 shrink-0 cursor-pointer place-items-center rounded-[7px] border border-[var(--ds-gray-alpha-400)] bg-[var(--ds-background-100)] text-[var(--ds-gray-900)] outline-none transition-colors hover:bg-[var(--ds-gray-100)] hover:text-[var(--ds-gray-1000)] focus-visible:shadow-[var(--ds-focus-ring)]",
        "[&_svg]:size-4 [&_svg]:fill-transparent [&_svg]:transition-[fill] dark:[&_svg]:fill-current",
        className,
      )}
      onClick={() => setTheme(dark ? "light" : "dark")}
      title="Dark theme"
      type="button"
    >
      <Moon aria-hidden="true" />
    </button>
  );
}
