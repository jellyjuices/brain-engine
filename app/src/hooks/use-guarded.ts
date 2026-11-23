import { useRef, useState } from "react";

interface RunOptions<K, T> {
  key?: K;
  stayBusy?: (result: T) => boolean;
}

export function useGuarded<K extends string = string>() {
  const running = useRef(false);
  const [doing, setDoing] = useState<K | null>(null);

  async function run<T>(
    work: () => Promise<T>,
    { key, stayBusy }: RunOptions<K, T> = {},
  ): Promise<T | undefined> {
    if (running.current) return undefined;
    running.current = true;
    setDoing(key ?? ("busy" as K));
    let stay = false;
    try {
      const result = await work();
      stay = stayBusy?.(result) ?? false;
      return result;
    } finally {
      if (!stay) {
        running.current = false;
        setDoing(null);
      }
    }
  }

  return { busy: doing !== null, doing, run };
}
