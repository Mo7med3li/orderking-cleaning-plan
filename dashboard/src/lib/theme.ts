export type Theme = "light" | "dark";

export const THEME_KEY = "orderking_admin_theme";

function isTheme(value: string | null): value is Theme {
  return value === "light" || value === "dark";
}

/** Saved choice, or light when storage is empty, blocked, or invalid. */
export function readStoredTheme(): Theme {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    return isTheme(stored) ? stored : "light";
  } catch (error) {
    console.warn("Could not read the saved theme. Using the light theme.", error);
    return "light";
  }
}

/** Puts `dark` on `<html>` so the dark color tokens and `dark:` styles apply. */
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  document.documentElement.style.colorScheme = theme;
}

/** Saves the choice. If storage fails, the chosen theme still applies until the page reloads. */
export function storeTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch (error) {
    console.warn("Could not save the theme choice.", error);
  }
}
