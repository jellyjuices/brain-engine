import { useState } from "react";
import {
  ArrowClockwiseIcon,
  ArrowsClockwiseIcon,
  ChartPieIcon,
  CloudSlashIcon,
  LinkIcon,
  SparkleIcon,
} from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { HomeServer } from "@/screens/settings/home-server.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { GoOnlineWizard } from "./go-online-wizard.tsx";
import {
  AGENT_WORDS,
  SERVER_WORDS,
  SETTINGS_WORDS,
  storageTotal,
  STORAGE_WORDS,
} from "./settings-page-data.ts";
import { OpenRow, usePageNav } from "./settings-page-nest.tsx";
import { AI_WORDS } from "./settings-page-privacy-words.ts";
import type { SettingsSample } from "./settings-page-state.ts";
import styles from "./settings-page.module.css";

const ANSWER_MS = 1500;

export function CheckAgain() {
  const [checking, setChecking] = useState(false);

  function check() {
    setChecking(true);
    window.setTimeout(() => {
      setChecking(false);
      toast(SERVER_WORDS.stillAway, { tone: "error" });
    }, ANSWER_MS);
  }

  return (
    <Button block icon={ArrowClockwiseIcon} busy={checking} onClick={check}>
      {copy.common.tryAgain}
    </Button>
  );
}

function AwayServer() {
  return (
    <div className={styles.stack}>
      <List>
        <ListRow
          variant="danger"
          icon={CloudSlashIcon}
          title={SERVER_WORDS.awayTitle}
          sub={SERVER_WORDS.lastReached}
        />
        <ListRow title={SERVER_WORDS.awaySafe} />
        <ListRow title={SERVER_WORDS.awayDo} />
      </List>
      <CheckAgain />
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

export function LinkDevicePage({ sample }: { sample: SettingsSample }) {
  const { back } = usePageNav();

  function leave() {
    toast(ONLINE_WORDS.later);
    back();
  }

  function finish(host: string) {
    sample.setHost(host);
    toast(ONLINE_WORDS.online(sample.name));
    back();
  }

  return <GoOnlineWizard scene="settings" onLeave={leave} onFinish={finish} />;
}

function agentLine({ agent, privacy }: SettingsSample): string {
  if (!agent) return SETTINGS_WORDS.notSetUp;
  return privacy.aiOn ? agent.name : `${agent.name} · ${AI_WORDS.nowOff}`;
}

export function ServerPage({ sample }: { sample: SettingsSample }) {
  if (sample.away) return <AwayServer />;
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
          sub={agentLine(sample)}
        />
        {sample.host ? (
          <ListRow icon={LinkIcon} title={ONLINE_WORDS.publish.done} sub={sample.host} />
        ) : (
          <OpenRow
            page="linkDevice"
            icon={LinkIcon}
            title={ONLINE_WORDS.title}
            sub={ONLINE_WORDS.notSetUp}
          />
        )}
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
