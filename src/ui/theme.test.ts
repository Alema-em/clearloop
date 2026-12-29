import assert from "node:assert/strict";
import { test } from "node:test";
import { THEME_BOOT_SCRIPT, THEME_KEY, resolveTheme, themeToggleLabel } from "./theme";

test("a saved light or dark choice wins over the system setting", () => {
  assert.equal(resolveTheme("light", true), "light");
  assert.equal(resolveTheme("dark", false), "dark");
});

test("a missing or unknown store follows the system setting", () => {
  assert.equal(resolveTheme(null, true), "dark");
  assert.equal(resolveTheme(null, false), "light");
  assert.equal(resolveTheme("sepia", true), "dark");
});

test("the theme button names the theme it will switch to", () => {
  assert.equal(themeToggleLabel("light"), "Switch to dark theme");
  assert.equal(themeToggleLabel("dark"), "Switch to light theme");
});

test("the boot script reads the saved theme inside try and catch", () => {
  assert.match(THEME_BOOT_SCRIPT, /try\{/);
  assert.match(THEME_BOOT_SCRIPT, /localStorage\.getItem/);
  assert.match(THEME_BOOT_SCRIPT, new RegExp(THEME_KEY));
  assert.match(THEME_BOOT_SCRIPT, /prefers-color-scheme: dark/);
});
