import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import {
  NEEDS_SERVER,
  SETTINGS_WORDS,
  SORT_STEPS,
  WAITING_LINES,
  type SortStep,
} from "./settings-page-data.ts";

export function NotSynced() {
  const [lines, setLines] = useState(WAITING_LINES);
  if (!lines.length) return null;

  function sync() {
    setLines([]);
    toast(copy.sync.none);
  }

  return (
    <List label={copy.settings.unsent}>
      <ListRow
        title={copy.settings.unsent}
        sub={copy.settings.unsentHint}
        end={
          <>
            <span>{lines.length}</span>
            <Button variant="outlined" size="sm" onClick={sync}>
              {copy.settings.syncNow}
            </Button>
          </>
        }
      />
      {lines.map((line) => (
        <ListRow key={line} title={line} />
      ))}
    </List>
  );
}

export function ServerStatus({ away }: { away: boolean }) {
  if (away)
    return (
      <List>
        <ListRow title={SETTINGS_WORDS.away} sub={SETTINGS_WORDS.awayHint} />
      </List>
    );
  return (
    <List>
      <ListRow title={SETTINGS_WORDS.connected} sub={SETTINGS_WORDS.connectedHint} />
      <ListRow
        title={SETTINGS_WORDS.storage}
        sub={SETTINGS_WORDS.storageHint}
        end={SETTINGS_WORDS.storageTotal}
      />
    </List>
  );
}

export function FingerprintSample() {
  const [on, setOn] = useState(true);
  return (
    <ListRow
      title={<span id="mock-fingerprint">{copy.settings.fingerprint}</span>}
      sub={copy.settings.fingerprintHint}
      end={<Switch on={on} labelledBy="mock-fingerprint" onToggle={() => setOn(!on)} />}
    />
  );
}

function SortRow({ step, away }: { step: SortStep; away: boolean }) {
  const stopped = away && step.needsServer;
  return (
    <ListRow
      title={step.title}
      sub={stopped ? NEEDS_SERVER : step.sub}
      end={SETTINGS_WORDS.states[stopped ? "off" : step.state]}
    />
  );
}

export function SortSteps({ away }: { away: boolean }) {
  return (
    <section>
      <SectionHeader title={SETTINGS_WORDS.sort} />
      <List>
        {SORT_STEPS.map((step) => (
          <SortRow key={step.title} step={step} away={away} />
        ))}
      </List>
    </section>
  );
}

export function OpensRow({ group, title, sub }: { group: string; title: string; sub: string }) {
  return (
    <section>
      <SectionHeader title={group} />
      <List>
        <ListRow
          title={title}
          sub={sub}
          chevron
          onClick={() => toast(SETTINGS_WORDS.opens(title))}
        />
      </List>
    </section>
  );
}
