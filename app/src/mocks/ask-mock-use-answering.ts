import { useEffect, useState } from "react";
import type { Answering } from "./ask-mock-data.ts";

export function useAnswering<T extends string>(start: T | Answering, done: Answering = "answer") {
  const [state, setState] = useState<T | Answering>(start);
  useEffect(() => {
    if (state !== "working") return;
    const timer = setTimeout(() => setState(done), 2000);
    return () => clearTimeout(timer);
  }, [state, done]);
  return [state, setState] as const;
}
