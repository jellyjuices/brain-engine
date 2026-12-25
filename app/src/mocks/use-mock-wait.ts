import { useEffect, useState } from "react";

export function useMockWait(onOver: () => void, ms = 2600) {
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => {
      setWaiting(false);
      onOver();
    }, ms);
    return () => clearTimeout(timer);
  }, [waiting, onOver, ms]);

  return { waiting, start: () => setWaiting(true) };
}
