import { useEffect, useEffectEvent, useRef, useState } from "react";
import { fetchAgent, makeAgentToken } from "@/lib/sync/agent-api.ts";
import { failed, type Loaded } from "@/lib/sync/loaded.ts";

interface ClaudeDoor {
  token?: string;
  lastCall: string | null;
}

async function openDoor(): Promise<Loaded<ClaudeDoor>> {
  const agent = await fetchAgent();
  if (agent.kind !== "ready") return agent;
  const lastCall = agent.data.last_call;
  if (agent.data.has_token) return { kind: "ready", data: { lastCall } };
  const made = await makeAgentToken();
  return made.ok ? { kind: "ready", data: { token: made.data.token, lastCall } } : failed(made);
}

export function useClaudeDoor(opensNow: boolean) {
  const [door, setDoor] = useState<Loaded<ClaudeDoor>>({ kind: "loading" });
  const opening = useRef(false);
  const openFirst = useEffectEvent(() => {
    if (opensNow) void open();
  });

  useEffect(() => openFirst(), []);

  async function open() {
    if (opening.current || (door.kind === "ready" && door.data.token)) return;
    opening.current = true;
    setDoor({ kind: "loading" });
    setDoor(await openDoor());
    opening.current = false;
  }

  async function makeNew() {
    const made = await makeAgentToken();
    if (!made.ok) return made;
    const agent = await fetchAgent();
    const before = door.kind === "ready" ? door.data.lastCall : null;
    const lastCall = agent.kind === "ready" ? agent.data.last_call : before;
    setDoor({ kind: "ready", data: { token: made.data.token, lastCall } });
    return made;
  }

  return { door, open: () => void open(), makeNew };
}

export type ClaudeDoorState = ReturnType<typeof useClaudeDoor>;
