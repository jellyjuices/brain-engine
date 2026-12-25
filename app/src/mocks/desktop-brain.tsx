import { useState } from "react";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { areasOf } from "@/lib/notes/goals.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { back, go } from "@/lib/platform/router.ts";
import { BRAIN_SAMPLES, BRAIN_WORDS, FIRST_FOLDERS, type BrainView } from "./brain-tab-data.ts";
import { BrainHome } from "./brain-tab-home.tsx";
import { WinsPage } from "./brain-tab-page.tsx";
import { brainSampleOf, isBrainView, viewOfNote } from "./desktop-brain-data.ts";
import { DesktopFolder } from "./desktop-folder.tsx";
import { useDesktopLayout } from "./desktop-layout.ts";
import { DesktopNoteEdit } from "./desktop-note-edit.tsx";
import { DesktopNoteItem } from "./desktop-note-item.tsx";
import { DesktopSplit } from "./desktop-split.tsx";

const FIRST: BrainView = FIRST_FOLDERS[0] ?? "areas";

function goBrain() {
  back("/brain");
}

export function DesktopBrain() {
  const { rest } = useRoute();
  const { split } = useDesktopLayout();
  const notes = useNotes();
  const saved = notes?.length ? (BRAIN_SAMPLES.full?.wins ?? []) : [];
  const [added, setAdded] = useState<typeof saved>([]);
  const wins = [...added, ...saved];
  const picked = isBrainView(rest);
  const view = picked ? rest : FIRST;
  const onBack = split ? undefined : goBrain;

  function addWin(text: string) {
    setAdded([{ text, date: todayIso() }, ...added]);
  }

  return (
    <DesktopSplit
      title={copy.nav.brain}
      list={
        <BrainHome
          sample={notes && brainSampleOf(notes, wins)}
          openView={picked ? view : undefined}
          onOpen={(next) => go(`/brain/${next}`, split && picked)}
        />
      }
      item={
        view === "wins" ? (
          <WinsPage wins={wins} onAdd={addWin} onBack={onBack} />
        ) : (
          <DesktopFolder view={view} onBack={onBack} />
        )
      }
      itemKey={view}
      itemLabel={view === "wins" ? BRAIN_WORDS.wins : copy.nav.brain}
      picked={picked}
    />
  );
}

export function DesktopNote() {
  const { rest: path, params } = useRoute();
  const { split } = useDesktopLayout();
  const editing = params.has("edit");
  const note = useNotes()?.find((one) => one.path === path);
  const view = viewOfNote(path);
  const folder = isBrainView(view) && view !== "wins" ? view : "areas";
  return (
    <DesktopSplit
      title={copy.nav.brain}
      list={<DesktopFolder view={folder} open={path} onBack={goBrain} />}
      item={
        editing ? (
          <DesktopNoteEdit path={path} />
        ) : (
          <DesktopNoteItem key={path} path={path} onBack={split ? undefined : goBrain} />
        )
      }
      itemKey={editing ? `${path}?edit` : path}
      itemLabel={note?.title ?? copy.common.note}
      picked
      areas={note && areasOf(note)}
    />
  );
}
