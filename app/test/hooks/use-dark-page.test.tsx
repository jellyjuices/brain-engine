import { renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { useDarkPage } from "@/hooks/use-dark-page.ts";

const LIGHT = { media: "(prefers-color-scheme: light)", color: "#F6F3EE" };
const DARK = { media: "(prefers-color-scheme: dark)", color: "#14120F" };

function look() {
  const tags = [...document.querySelectorAll('meta[name="theme-color"]')];
  return {
    theme: document.documentElement.getAttribute("data-theme"),
    bar: tags.map((tag) => tag.getAttribute("content")),
  };
}

function setTheme(theme: string | null) {
  if (theme) document.documentElement.setAttribute("data-theme", theme);
}

function clearPage() {
  document.documentElement.removeAttribute("data-theme");
  document.querySelectorAll('meta[name="theme-color"]').forEach((tag) => tag.remove());
}

beforeEach(() => {
  clearPage();
  [LIGHT, DARK].forEach(({ media, color }) => {
    const tag = document.createElement("meta");
    tag.setAttribute("name", "theme-color");
    tag.setAttribute("media", media);
    tag.setAttribute("content", color);
    document.head.append(tag);
  });
});

afterEach(clearPage);

it.each([{ before: null }, { before: "light" }, { before: "dark" }])(
  "the page is dark while it is open, and gets the theme $before and its bar colours back",
  ({ before }) => {
    setTheme(before);

    const { unmount } = renderHook(useDarkPage);
    const open = look();
    unmount();

    expect(open).toEqual({ theme: "dark", bar: [DARK.color, DARK.color] });
    expect(look()).toEqual({ theme: before, bar: [LIGHT.color, DARK.color] });
  },
);
