import { useSyncExternalStore } from "react";

const SPLIT_QUERY = "(min-width: 70rem)";
const ROOMY_QUERY = "(min-width: 100rem)";

function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const list = matchMedia(query);
      list.addEventListener("change", onChange);
      return () => list.removeEventListener("change", onChange);
    },
    () => matchMedia(query).matches,
  );
}

export function useDesktopLayout() {
  return { split: useMedia(SPLIT_QUERY), roomy: useMedia(ROOMY_QUERY) };
}
