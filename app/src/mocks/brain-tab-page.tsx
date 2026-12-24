import { useState } from "react";
import { PlusIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { NotesEmptyState } from "@/components/empty-state/notes-empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { KindLook } from "@/lib/notes/kinds.ts";
import { longDate, todayIso } from "@/lib/notes/model.ts";
import type { NotesState } from "@/lib/sync/notes-state.ts";
import { OpenCountChip } from "@/screens/brain/open-count-chip.tsx";
import {
  BRAIN_SAMPLES,
  BRAIN_WORDS,
  brainLook,
  brainTitle,
  WINS_LOOK,
  type BrainFolder,
  type BrainItem,
  type BrainSample,
  type BrainView,
  type Win,
} from "./brain-tab-data.ts";
import { BrainHome } from "./brain-tab-home.tsx";

function ItemList({ items, look }: { items: BrainItem[]; look: KindLook }) {
  if (!items.length) return <EmptyState title={copy.notes.emptyFolder} />;
  return (
    <List>
      {items.map((item) => (
        <ListRow
          key={item.title}
          {...look}
          title={item.title}
          sub={item.sub}
          end={<OpenCountChip open={item.open ?? 0} />}
          chevron
          onClick={() => toast(BRAIN_WORDS.opens(item.title))}
        />
      ))}
    </List>
  );
}

function FolderPage({
  folder,
  sample,
  onBack,
}: {
  folder: BrainFolder;
  sample: BrainSample;
  onBack: () => void;
}) {
  const look = brainLook(folder);
  return (
    <>
      <PageHeader title={brainTitle(folder)} onBack={onBack} />
      <ItemList items={sample.folders[folder]} look={look} />
      {folder === "decisions" && sample.decided.length > 0 && (
        <>
          <SectionHeader title={BRAIN_WORDS.decided} count={sample.decided.length} />
          <ItemList items={sample.decided} look={look} />
        </>
      )}
    </>
  );
}

function WinsPage({
  wins,
  onAdd,
  onBack,
}: {
  wins: Win[];
  onAdd: (text: string) => void;
  onBack: () => void;
}) {
  async function add() {
    const text = await oneFieldSheet(BRAIN_WORDS.winSheet);
    if (!text) return;
    onAdd(text);
    toast(BRAIN_WORDS.winAdded);
  }

  return (
    <>
      <PageHeader
        title={BRAIN_WORDS.wins}
        onBack={onBack}
        action={
          <Button variant="secondary" icon={PlusIcon} onClick={() => void add()}>
            {BRAIN_WORDS.addWin}
          </Button>
        }
      />
      {!wins.length ? (
        <EmptyState title={BRAIN_WORDS.noWins} />
      ) : (
        <List>
          {wins.map((win) => (
            <ListRow
              key={`${win.date}:${win.text}`}
              {...WINS_LOOK}
              title={win.text}
              sub={longDate(win.date)}
            />
          ))}
        </List>
      )}
    </>
  );
}

function BrainPages({ start }: { start: BrainSample }) {
  const [sample, setSample] = useState(start);
  const [view, setView] = useState<BrainView | null>(null);

  function goHome() {
    setView(null);
  }

  function addWin(text: string) {
    setSample({ ...sample, wins: [{ text, date: todayIso() }, ...sample.wins] });
  }

  switch (view) {
    case null:
      return <BrainHome sample={sample} onOpen={setView} />;
    case "wins":
      return <WinsPage wins={sample.wins} onAdd={addWin} onBack={goHome} />;
    case "archive":
      return (
        <>
          <PageHeader title={copy.notes.archive} onBack={goHome} />
          <ItemList items={sample.archive} look={brainLook("projects")} />
        </>
      );
    default:
      return <FolderPage folder={view} sample={sample} onBack={goHome} />;
  }
}

export function BrainTab({ view }: { view: string }) {
  const sample = BRAIN_SAMPLES[view];
  if (sample) return <BrainPages start={sample} />;
  return (
    <>
      <PageHeader title={copy.nav.brain} />
      <NotesEmptyState
        state={view as NotesState}
        onRetry={() => toast(copy.states.loading(copy.states.yourNotes))}
      />
    </>
  );
}
