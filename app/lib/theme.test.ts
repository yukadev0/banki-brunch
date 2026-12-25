import { describe, expect, it } from "vitest";
import {
  THEME_STORAGE_KEY,
  applyTheme,
  getStoredTheme,
  resolveTheme,
} from "./theme";

function fakeStorage(initial: Record<string, string> = {}) {
  const data = { ...initial };
  return {
    data,
    getItem: (key: string) => data[key] ?? null,
    setItem: (key: string, value: string) => {
      data[key] = value;
    },
  };
}

function fakeRoot() {
  const classes = new Set<string>();
  return {
    classes,
    classList: {
      toggle: (name: string, force: boolean) => {
        if (force) classes.add(name);
        else classes.delete(name);
      },
      contains: (name: string) => classes.has(name),
    },
    style: { colorScheme: "" },
  };
}

describe("theme", () => {
  it("resolves stored preference over system preference", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });

  it("falls back to the system preference", () => {
    expect(resolveTheme(null, true)).toBe("dark");
    expect(resolveTheme(null, false)).toBe("light");
  });

  it("reads only valid values from storage", () => {
    const storage = fakeStorage({ [THEME_STORAGE_KEY]: "dark" });
    expect(getStoredTheme(storage)).toBe("dark");
    expect(getStoredTheme(fakeStorage({ [THEME_STORAGE_KEY]: "ocean" }))).toBeNull();
    expect(getStoredTheme(undefined)).toBeNull();
  });

  it("applies the dark class, color scheme and persists the choice", () => {
    const root = fakeRoot();
    const storage = fakeStorage();

    applyTheme("dark", root, storage);
    expect(root.classList.contains("dark")).toBe(true);
    expect(root.style.colorScheme).toBe("dark");
    expect(storage.data[THEME_STORAGE_KEY]).toBe("dark");

    applyTheme("light", root, storage);
    expect(root.classList.contains("dark")).toBe(false);
    expect(root.style.colorScheme).toBe("light");
    expect(storage.data[THEME_STORAGE_KEY]).toBe("light");
  });
});
