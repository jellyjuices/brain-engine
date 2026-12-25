import { useState } from "react";
import { ArrowsClockwiseIcon, ChartPieIcon, LinkIcon, SparkleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { HomeServer } from "@/screens/settings/home-server.tsx";
import { BRAIN, workersHost } from "./pairing-data.ts";
import {
  AGENT_WORDS,
  SERVER_WORDS,
  SETTINGS_WORDS,
  storageTotal,
  STORAGE_WORDS,
} from "./settings-page-data.ts";
import { OpenRow } from "./settings-page-nest.tsx";
import type { SettingsSample } from "./settings-page-state.ts";
import styles from "./settings-page.module.css";

const ANSWER_MS = 1500;

export function openLinkDevice() {
  toast(SETTINGS_WORDS.opensMock(SERVER_WORDS.link, "G1"));
}

function AwayServer() {
  const [checking, setChecking] = useState(false);

  function check() {
    setChecking(true);
    window.setTimeout(() => {
      setChecking(false);
      toast(SERVER_WORDS.stillAway, { tone: "error" });
    }, ANSWER_MS);
  }

  return (
    <div className={styles.stack}>
      <List>
        <ListRow title={SERVER_WORDS.awayTitle} sub={SERVER_WORDS.lastReached} />
        <ListRow title={SERVER_WORDS.awaySafe} />
        <ListRow title={SERVER_WORDS.awayDo} />
      </List>
      <Button block busy={checking} onClick={check}>
        {SERVER_WORDS.checkAgain}
      </Button>
      <List>
        <ListRow icon={ChartPieIcon} title={STORAGE_WORDS.title} sub={SETTINGS_WORDS.needsServer} />
        <ListRow icon={SparkleIcon} title={AGENT_WORDS.title} sub={SETTINGS_WORDS.needsServer} />
      </List>
    </div>
  );
}

function RestartRow() {
  const [busy, setBusy] = useState(false);

  async function restart() {
    const answer = await confirmSheet(SERVER_WORDS.restartAsk, copy.settings.updateAskHint, [
      { id: "restart", label: SERVER_WORDS.restart },
      { id: "keep", label: copy.settings.notNow, variant: "outlined" },
    ]);
    if (answer !== "restart") return;
    setBusy(true);
    window.setTimeout(() => {
      setBusy(false);
      toast(SERVER_WORDS.restarted);
    }, ANSWER_MS * 2);
  }

  if (busy) return <ListRow title={SERVER_WORDS.restarting} sub={copy.settings.restartHint} busy />;
  return (
    <ListRow
      icon={ArrowsClockwiseIcon}
      title={SERVER_WORDS.restart}
      sub={SERVER_WORDS.restartHint}
      onClick={() => void restart()}
    />
  );
}

export function ServerPage({ sample }: { sample: SettingsSample }) {
  if (sample.away) return <AwayServer />;
  const online = `${SERVER_WORDS.brainOnline} · ${workersHost(BRAIN.account)}`;
  return (
    <>
      <List>
        <ListRow title={SERVER_WORDS.connected} sub={SERVER_WORDS.connectedHint} />
      </List>
      <List>
        <OpenRow
          page="agent"
          icon={SparkleIcon}
          title={AGENT_WORDS.title}
          sub={sample.agent?.name ?? SETTINGS_WORDS.notSetUp}
        />
        <ListRow
          icon={LinkIcon}
          title={SERVER_WORDS.link}
          sub={sample.fresh ? SETTINGS_WORDS.notSetUp : online}
          chevron
          onClick={openLinkDevice}
        />
        <OpenRow
          page="storage"
          icon={ChartPieIcon}
          title={STORAGE_WORDS.title}
          sub={storageTotal(sample.fresh)}
        />
      </List>
      <section aria-live="polite">
        <SectionHeader title={SERVER_WORDS.version} />
        <HomeServer update={sample.update} />
      </section>
      <List>
        <RestartRow />
      </List>
    </>
  );
}
