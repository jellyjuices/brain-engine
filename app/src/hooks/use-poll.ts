import { useEffect, useRef } from "react";

export function usePoll(fn: () => unknown, ms: number, on: boolean) {
  const latest = useRef(fn);
  useEffect(() => {
    latest.current = fn;
  });
  useEffect(() => {
    if (!on) return;
    const timer = window.setInterval(() => void latest.current(), ms);
    return () => window.clearInterval(timer);
  }, [ms, on]);
}
