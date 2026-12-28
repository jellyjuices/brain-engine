import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { flush } from "@/lib/sync/outbox.ts";

export function useSendNow() {
  const [sending, setSending] = useState(false);

  async function send() {
    setSending(true);
    const { sent, dropped, left } = await flush();
    setSending(false);
    if (left === 0) toast(copy.sync.allSynced);
    else if (!sent.length && !dropped.length) toast(copy.settings.stillAway, { tone: "error" });
  }

  return { sending, send };
}
