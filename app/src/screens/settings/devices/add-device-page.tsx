import { useState } from "react";
import { PairCode } from "@/components/pair-code/pair-code.tsx";
import { usePoll } from "@/hooks/use-poll.ts";
import { backUp } from "@/lib/platform/router.ts";
import type { LinkedDevice } from "@/lib/sync/devices-api.ts";
import { pagePath } from "@/screens/settings/page-ids.ts";
import type { SettingsState } from "@/screens/settings/use-settings.ts";
import { ClaimApproval } from "./claim-approval.tsx";
import { DevicesNotLoaded } from "./devices-not-loaded.tsx";
import { NewDevice } from "./new-device.tsx";
import { useClaims } from "./use-claims.ts";
import { LINK_POLL_MS } from "./use-devices.ts";
import { useLeaveHidden } from "./use-leave-hidden.ts";

function idsOf(list: LinkedDevice[]): string[] {
  return list.map(({ id }) => id);
}

function LinkNewDevice({ list, poll }: { list: LinkedDevice[]; poll: () => void }) {
  const [known, setKnown] = useState(() => idsOf(list));
  const added = list.filter(({ id }) => !known.includes(id));
  const { claim, approved, busy, send, forget } = useClaims(!added.length, poll);
  const device = approved ?? added.find(({ run }) => run !== "linking") ?? added[0];
  usePoll(
    poll,
    LINK_POLL_MS,
    added.every(({ run }) => run === "linking"),
  );

  function addAnother() {
    setKnown([...idsOf(list), ...(approved ? [approved.id] : [])]);
    forget();
  }

  return (
    <NewDevice device={device} onDone={() => backUp(pagePath("devices"))} onAnother={addAnother}>
      {claim ? (
        <ClaimApproval claim={claim} busy={busy} onAnswer={(answer) => send(claim, answer)} />
      ) : (
        <PairCode />
      )}
    </NewDevice>
  );
}

export function AddDevicePage({ settings }: { settings: SettingsState }) {
  const { kind, list, poll, retry } = settings.devices;
  useLeaveHidden(kind);
  if (kind === "missing" || !list) return <DevicesNotLoaded kind={kind} onRetry={retry} />;
  return <LinkNewDevice list={list} poll={poll} />;
}
