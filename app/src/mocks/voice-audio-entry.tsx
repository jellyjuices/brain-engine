import styles from "./voice-audio.module.css";
import { DotsThreeIcon } from "@phosphor-icons/react";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { SPOKEN, VOICE_WORDS } from "./voice-audio-data.ts";
import { MockPage } from "./voice-audio-page.tsx";
import { AudioPlayer } from "./voice-audio-player.tsx";

export function MockEntry({
  textLater = false,
  onBack,
}: {
  textLater?: boolean;
  onBack: () => void;
}) {
  return (
    <MockPage
      header={
        <PageHeader
          kicker={`${VOICE_WORDS.kicker} · ${SPOKEN.date}`}
          title={SPOKEN.title}
          onBack={onBack}
          action={<IconButton icon={DotsThreeIcon} label={copy.notes.options} onClick={() => {}} />}
        />
      }
    >
      <AudioPlayer seconds={SPOKEN.seconds} />
      <section>
        <SectionHeader title={VOICE_WORDS.transcript} />
        {textLater ? (
          <List>
            <ListRow title={VOICE_WORDS.working} sub={VOICE_WORDS.textLater} busy />
          </List>
        ) : (
          <div className={styles.transcript}>
            <Markdown src={SPOKEN.text} path="journal/2026-12-10-1942-walk-with-mika.md" />
          </div>
        )}
      </section>
    </MockPage>
  );
}
