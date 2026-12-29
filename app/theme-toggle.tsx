"use client";

import { useEffect, useState } from "react";
import { THEME_KEY, resolveTheme, themeToggleLabel, type ThemeName } from "../src/ui/theme";

function readTheme(): ThemeName {
  const attr = document.documentElement.getAttribute("data-theme");
  if (attr === "light" || attr === "dark") return attr;
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(THEME_KEY);
  } catch {
    stored = null;
  }
  return resolveTheme(stored, window.matchMedia("(prefers-color-scheme: dark)").matches);
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemeName>("light");

  useEffect(() => {
    setTheme(readTheme());
  }, []);

  function toggle() {
    const next: ThemeName = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.setAttribute("data-theme", next);
    document.documentElement.style.colorScheme = next;
    try {
      localStorage.setItem(THEME_KEY, next);
    } catch {
      // A blocked store still leaves the theme on the page for this visit.
    }
  }

  return (
    <button type="button" className="theme-toggle" onClick={toggle} aria-label={themeToggleLabel(theme)}>
      {theme === "dark" ? (
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <circle cx="10" cy="10" r="4" fill="currentColor" />
          <g stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <path d="M10 2.2v1.8M10 16v1.8M2.2 10h1.8M16 10h1.8M4.4 4.4l1.3 1.3M14.3 14.3l1.3 1.3M4.4 15.6l1.3-1.3M14.3 5.7l1.3-1.3" />
          </g>
        </svg>
      ) : (
        <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
          <path
            d="M11.4 3.2a6.8 6.8 0 1 0 5.4 10.6 5.6 5.6 0 0 1-5.4-10.6z"
            fill="currentColor"
          />
        </svg>
      )}
    </button>
  );
}
