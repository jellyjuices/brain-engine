import { useLayoutEffect } from "react";

export function useDarkPage() {
  useLayoutEffect(() => {
    const page = document.documentElement;
    page.dataset.theme = "dark";
    return () => {
      delete page.dataset.theme;
    };
  }, []);
}
