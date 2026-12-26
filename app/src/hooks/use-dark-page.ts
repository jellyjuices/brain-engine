import { useLayoutEffect } from "react";

function themeColorTags() {
  return [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
}

export function useDarkPage() {
  useLayoutEffect(() => {
    const page = document.documentElement;
    const theme = page.dataset.theme;
    const tags = themeColorTags().map((tag) => ({ tag, color: tag.content }));
    const dark = tags.find(({ tag }) => tag.getAttribute("media")?.includes("dark"))?.color;
    page.dataset.theme = "dark";
    if (dark) tags.forEach(({ tag }) => (tag.content = dark));
    return () => {
      if (theme === undefined) delete page.dataset.theme;
      else page.dataset.theme = theme;
      tags.forEach(({ tag, color }) => (tag.content = color));
    };
  }, []);
}
