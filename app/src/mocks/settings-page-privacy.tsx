import {
  CloudSlashIcon,
  EyeSlashIcon,
  NotePencilIcon,
  SparkleIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { turnOffAiSheet } from "./settings-page-ai-sheet.tsx";
import { SERVER_WORDS, type Agent } from "./settings-page-data.ts";
import { OpenRow, type PageTree } from "./settings-page-nest.tsx";
import {
  AI_WORDS,
  PRIVACY_WORDS,
  SENSITIVE_WORDS,
  WRITES_WORDS,
} from "./settings-page-privacy-words.ts";
import { sensitivePages } from "./settings-page-sensitive.tsx";
import { CheckAgain } from "./settings-page-server.tsx";
import type { SettingsSample } from "./settings-page-state.ts";
import { IntakeWritesPage } from "./settings-page-writes.tsx";
import styles from "./settings-page.module.css";

const AI_LABEL = "mock-ai";

function aiLine(on: boolean, agent: Agent | null): string {
  if (!agent) return AI_WORDS.noAgent;
  return on ? AI_WORDS.reads(agent) : AI_WORDS.readsNone;
}

function AiRow({ sample }: { sample: SettingsSample }) {
  const { agent, away, privacy } = sample;
  const { aiOn, setAiOn } = privacy;
  const row = { icon: SparkleIcon, sub: aiLine(aiOn, agent) };

  async function toggle() {
    if (aiOn && !(await turnOffAiSheet())) return;
    setAiOn(!aiOn);
    toast(aiOn ? AI_WORDS.nowOff : AI_WORDS.nowOn);
  }

  if (away)
    return <ListRow {...row} title={AI_WORDS.title} end={aiOn ? AI_WORDS.on : AI_WORDS.off} />;
  if (!agent) return <OpenRow page="agent" {...row} title={AI_WORDS.title} />;
  return (
    <ListRow
      {...row}
      title={<span id={AI_LABEL}>{AI_WORDS.title}</span>}
      end={<Switch on={aiOn} labelledBy={AI_LABEL} onToggle={() => void toggle()} />}
    />
  );
}

function PrivacyPage({ sample }: { sample: SettingsSample }) {
  const { away, privacy } = sample;
  const { words, locked, parts } = privacy;
  const less = parts.filter(({ level }) => level !== "full").length;

  function row(page: string, icon: PhosphorIcon, title: string, sub: string) {
    if (away) return <ListRow icon={icon} title={title} sub={sub} />;
    return <OpenRow page={page} icon={icon} title={title} sub={sub} />;
  }

  return (
    <>
      {away && (
        <div className={styles.stack}>
          <List>
            <ListRow
              icon={CloudSlashIcon}
              title={SERVER_WORDS.awayTitle}
              sub={PRIVACY_WORDS.awaySafe}
            />
          </List>
          <CheckAgain />
        </div>
      )}
      <List>
        <AiRow sample={sample} />
      </List>
      <List>
        {row(
          "sensitive",
          EyeSlashIcon,
          SENSITIVE_WORDS.title,
          SENSITIVE_WORDS.summary(words.length, locked.length),
        )}
        {row(
          "intakeWrites",
          NotePencilIcon,
          WRITES_WORDS.title,
          WRITES_WORDS.summary(less, parts.length),
        )}
      </List>
    </>
  );
}

function aiState({ agent, privacy }: SettingsSample): string {
  if (!agent) return PRIVACY_WORDS.noAgent;
  return privacy.aiOn ? PRIVACY_WORDS.aiOn : PRIVACY_WORDS.aiOff;
}

export function privacyPages(sample: SettingsSample): PageTree {
  const { away, privacy } = sample;
  const page = {
    title: PRIVACY_WORDS.title,
    sub: PRIVACY_WORDS.hint,
    summary: `${aiState(sample)} · ${SENSITIVE_WORDS.notesLocked(privacy.locked.length)}`,
    body: <PrivacyPage sample={sample} />,
  };
  if (away) return { privacy: page };
  return {
    privacy: page,
    ...sensitivePages(sample),
    intakeWrites: {
      parent: "privacy",
      title: WRITES_WORDS.title,
      sub: WRITES_WORDS.hint,
      body: <IntakeWritesPage privacy={privacy} />,
    },
  };
}
