import { useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { useOutboxCount } from "@/hooks/use-outbox-count.ts";
import { useSyncState } from "@/hooks/use-sync-state.ts";
import { isEnrolled } from "@/lib/lock/fingerprint.ts";
import { lockAfter } from "@/lib/lock/lock-after.ts";
import { fetchPluginFaults, fetchStorage } from "@/lib/sync/home-server-api.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { useDevices } from "./devices/use-devices.ts";
import { useAgent } from "./use-agent.ts";
import { usePrivacy } from "./use-privacy.ts";
import { useRestart } from "./use-restart.ts";
import { useUpdate } from "./use-update.ts";

function readLock() {
  return { after: lockAfter(), fingerprint: isEnrolled() };
}

export function useSettings() {
  const update = useUpdate();
  const restart = useRestart(update);
  const devices = useDevices();
  const { offline, lastSync } = useSyncState();
  const waiting = useOutboxCount();
  const [lock, setLock] = useState(readLock);

  const { loaded, starting } = update;
  const isBusy = restart.busy || starting !== null;
  const cannotReach = loaded.kind === "loading" ? offline : loaded.kind === "offline";
  const away = cannotReach && !isBusy;

  const connection = `${away} ${restart.busy}`;
  const storage = useLoaded(fetchStorage, connection);
  const plugins = useLoaded(fetchPluginFaults, connection);
  const privacy = usePrivacy(connection);
  const agent = useAgent(connection);

  async function checkAgain() {
    const answer = await update.ask();
    if (answer.kind === "offline") toast(copy.settings.stillAway, { tone: "error" });
    else void syncNow();
  }

  return {
    update,
    restart,
    devices,
    away,
    lastSync,
    waiting,
    storage,
    privacy,
    agent,
    faults: plugins.loaded.kind === "ready" ? plugins.loaded.data : [],
    lock,
    checkAgain,
    onLockChange: () => setLock(readLock()),
  };
}

export type SettingsState = ReturnType<typeof useSettings>;
