export const THEME_KEY = "clearloop-theme";

export type ThemeName = "light" | "dark";

/** Stored choice wins. Anything else follows the system setting. */
export function resolveTheme(stored: string | null, prefersDark: boolean): ThemeName {
  if (stored === "light" || stored === "dark") return stored;
  return prefersDark ? "dark" : "light";
}

export function themeToggleLabel(theme: ThemeName): string {
  return theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
}

/** Inline, runs before first paint. localStorage is wrapped so a blocked store cannot crash the page. */
export const THEME_BOOT_SCRIPT = `(function(){try{var stored=null;try{stored=localStorage.getItem(${JSON.stringify(THEME_KEY)})}catch(e){}var theme=stored==="light"||stored==="dark"?stored:(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light");document.documentElement.setAttribute("data-theme",theme);document.documentElement.style.colorScheme=theme;}catch(e){}})();`;
