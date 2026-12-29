import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { askPassword } from "@/lib/flows/lock/password-flow.ts";
import { isEnrolled, verify } from "@/lib/lock/fingerprint.ts";
import { hasVault } from "@/lib/lock/vault.ts";

export function useLockGate(title: string, onOpen: () => void) {
  const [waiting, setWaiting] = useState(false);
  const [hasPassword, setHasPassword] = useState(true);
  const isShown = useRef(false);
  const finger = isEnrolled();

  useEffect(() => {
    isShown.current = true;
    void hasVault().then(
      (has) => isShown.current && setHasPassword(has),
      () => undefined,
    );
    return () => {
      isShown.current = false;
    };
  }, []);

  async function byFingerprint() {
    setWaiting(true);
    const failure = await verify();
    if (!isShown.current) return;
    setWaiting(false);
    if (failure) toast(failure, { tone: "error" });
    else onOpen();
  }

  async function byPassword() {
    try {
      const isRight = await askPassword(title);
      if (isRight && isShown.current) onOpen();
    } catch {
      toast(copy.lock.broken, { tone: "error" });
    }
  }

  const words = copy.privacy.locked;
  if (!finger && !hasPassword) return { body: words.holdsWord, onOpen };
  return {
    body: `${words.holdsWord} ${words.openWith(finger)}`,
    waiting,
    onFingerprint: finger ? () => void byFingerprint() : undefined,
    onPassword: hasPassword ? () => void byPassword() : undefined,
  };
}
