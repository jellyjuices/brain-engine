import { useState } from "react";
import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { areasOf } from "@/lib/notes/goals.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { back, go } from "@/lib/platform/router.ts";
import { BRAIN_SAMPLES, BRAIN_WORDS, FIRST_FOLDERS, type BrainView } from "./brain-tab-data.ts";
import { BrainHeader, BrainHome } from "./brain-tab-home.tsx";
import { WinsPage } from "./brain-tab-page.tsx";
import { brainSampleOf, hasNothing, isBrainView, viewOfNote } from "./desktop-brain-data.ts";
import { DesktopFolder } from "./desktop-folder.tsx";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { DesktopSplit } from "@/shell/split/desktop-split.tsx";
import { DesktopNoteEdit } from "./desktop-note-edit.tsx";
import { DesktopNoteItem } from "./desktop-note-item.tsx";
import { DESKTOP_WORDS } from "./desktop-words.ts";

const FIRST: BrainView = FIRST_FOLDERS[0] ?? "areas";

function goBrain() {
  back("/brain");
}

function useWins(hasNotes: boolean) {
  const saved = (hasNotes && BRAIN_SAMPLES.full?.wins) || [];
  const [added, setAdded] = useState<typeof saved>([]);

  function addWin(text: string) {
    setAdded([{ text, date: todayIso() }, ...added]);
  }

  return { wins: [...added, ...saved], addWin };
}

export function DesktopBrain() {
  const { rest } = useRoute();
  const { split } = useDesktopLayout();
  const notes = useNotes();
  const { wins, addWin } = useWins(!!notes?.length);
  const picked = isBrainView(rest);
  const view = picked ? rest : FIRST;
  const onBack = split ? undefined : goBrain;
  const sample = notes && brainSampleOf(notes, wins);
  const isEmpty = !picked && sample !== null && hasNothing(sample);

  return (
    <DesktopSplit
      title={copy.nav.brain}
      list={
        isEmpty ? (
          <BrainHeader />
        ) : (
          <BrainHome
            sample={sample}
            openView={picked ? view : undefined}
            onOpen={(next) => go(`/brain/${next}`, split && picked)}
          />
        )
      }
      empty={
        isEmpty && (
          <EmptyState
            {...DESKTOP_WORDS.brainEmpty}
            action={
              <Button icon={PlusIcon} onClick={() => go("/build/person")}>
                {copy.notes.addIn.people}
              </Button>
            }
          />
        )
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
