import { useEffect, useState } from "react";
import { isSupported } from "@/lib/lock/fingerprint.ts";

export function useFingerprintSupport(): boolean {
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    void isSupported().then(setSupported);
  }, []);

  return supported;
}
