import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import { SPOKEN, VOICE_WORDS } from "./voice-audio-data.ts";
import { MockEntry } from "./voice-audio-entry.tsx";
import { clock } from "@/components/voice-recorder/levels.ts";
import { MockPage } from "./voice-audio-page.tsx";
import { MockRecorder, type RecordStep } from "./voice-audio-recorder.tsx";

type Screen = "journal" | "record" | "entry";

export function MockVoiceApp({
  start,
  step,
  textLater,
}: {
  start: Screen;
  step?: RecordStep;
  textLater?: boolean;
}) {
  const [screen, setScreen] = useState<Screen>(start);
  const [added, setAdded] = useState(start !== "record");

  function addEntry() {
    setAdded(true);
    setScreen("entry");
    toast(VOICE_WORDS.added);
  }

  if (screen === "entry")
    return (
      <>
        <MockEntry textLater={textLater} onBack={() => setScreen("journal")} />
        <Toasts />
      </>
    );

  return (
    <MockPage header={<PageHeader title={copy.nav.journal} />}>
      <List>
        {added && (
          <ListRow
            {...typeLook("Journal")}
            title={SPOKEN.title}
            sub={`${SPOKEN.date} · ${clock(SPOKEN.seconds)}`}
            chevron
            onClick={() => setScreen("entry")}
          />
        )}
        <ListRow
          {...typeLook("Journal")}
          title="Sunday plans with the kids"
          sub="Sun Dec 7 · 9:15 am"
          chevron
          onClick={() => {}}
        />
      </List>
      {screen === "record" && (
        <MockRecorder step={step} onAdd={addEntry} onClose={() => setScreen("journal")} />
      )}
      <Toasts />
    </MockPage>
  );
}
