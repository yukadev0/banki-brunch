export type Theme = "light" | "dark";

export const THEME_STORAGE_KEY = "banki-brunch-theme";

/** Runs in <head> before paint so the saved theme never flashes. */
export const THEME_INIT_SCRIPT = `(function(){try{var k="${THEME_STORAGE_KEY}";var s=localStorage.getItem(k);var d=s==="dark"||(!s&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.classList.toggle("dark",d);r.style.colorScheme=d?"dark":"light";}catch(e){}})();`;

type StorageLike = Pick<Storage, "getItem" | "setItem">;

export function getStoredTheme(storage: StorageLike | undefined): Theme | null {
  const value = storage?.getItem(THEME_STORAGE_KEY);
  return value === "light" || value === "dark" ? value : null;
}

export function resolveTheme(stored: Theme | null, prefersDark: boolean): Theme {
  return stored ?? (prefersDark ? "dark" : "light");
}

export type ThemeRoot = {
  classList: { toggle: (token: string, force: boolean) => unknown };
  style: { colorScheme: string };
};

export function applyTheme(
  theme: Theme,
  root: ThemeRoot,
  storage?: Pick<Storage, "setItem">,
): void {
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  storage?.setItem(THEME_STORAGE_KEY, theme);
}

let currentTheme: Theme =
  typeof document !== "undefined" && document.documentElement.classList.contains("dark")
    ? "dark"
    : "light";

const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

export function subscribeTheme(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getTheme(): Theme {
  return currentTheme;
}

export function getServerTheme(): Theme {
  return "light";
}

export function setTheme(theme: Theme): void {
  currentTheme = theme;
  if (typeof document !== "undefined") {
    const storage = typeof localStorage !== "undefined" ? localStorage : undefined;
    applyTheme(theme, document.documentElement, storage);
  }
  emit();
}

export function toggleTheme(): void {
  setTheme(currentTheme === "dark" ? "light" : "dark");
}
