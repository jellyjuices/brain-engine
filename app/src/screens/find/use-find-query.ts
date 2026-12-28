import { useState } from "react";
import { useRoute } from "@/hooks/use-route.ts";
import { go } from "@/lib/platform/router.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { findHref } from "./find-href.ts";

export function useFindQuery() {
  const route = useRoute();
  const onFind = route.name === "find";
  const written = (onFind && route.params.get("q")) || "";
  const { split } = useDesktopLayout();
  const [seen, setSeen] = useState(written);
  const [value, setValue] = useState(written);
  if (written !== seen) {
    setSeen(written);
    setValue(written);
  }

  function type(next: string) {
    setValue(next);
    if (split) go(findHref(next), true);
  }

  const wanted = onFind ? route.params.get("open") : null;
  return { value, type, wanted };
}
