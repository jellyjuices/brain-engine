import { useRef, useState } from "react";
import { usePoll } from "@/hooks/use-poll.ts";
import { sendAnswer, type ClaimAnswer } from "@/lib/flows/link/claims-flow.ts";
import { fetchClaims, type DeviceClaim } from "@/lib/sync/claims-api.ts";
import { LINK_POLL_MS } from "./use-devices.ts";

export function useClaims(on: boolean, onApproved: () => void) {
  const [claims, setClaims] = useState<DeviceClaim[]>([]);
  const [approved, setApproved] = useState<DeviceClaim>();
  const [busy, setBusy] = useState<ClaimAnswer>();
  const answered = useRef(new Set<string>());

  async function poll() {
    if (document.visibilityState !== "visible") return;
    const found = await fetchClaims();
    if (found) setClaims(found.filter(({ id }) => !answered.current.has(id)));
  }
  usePoll(poll, LINK_POLL_MS, on && !approved);

  async function send(claim: DeviceClaim, answer: ClaimAnswer) {
    setBusy(answer);
    const result = await sendAnswer(claim, answer);
    setBusy(undefined);
    if (result === "failed") return;
    answered.current.add(claim.id);
    setClaims((now) => now.filter(({ id }) => id !== claim.id));
    if (result !== "done" || answer !== "approve") return;
    setApproved(claim);
    onApproved();
  }

  return {
    claim: claims[0],
    approved,
    busy,
    send: (claim: DeviceClaim, answer: ClaimAnswer) => void send(claim, answer),
    forget: () => setApproved(undefined),
  };
}
