import { useState } from "react";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { todayIso } from "@/lib/notes/model.ts";
import { BrainItems, DecisionItems } from "@/screens/brain/brain-items.tsx";
import { AddWinButton, WinList } from "@/screens/wins/win-list.tsx";
import {
  BRAIN_WORDS,
  brainLook,
  brainTitle,
  type BrainFolder,
  type BrainItem,
  type BrainSample,
  type Win,
} from "./brain-tab-data.ts";
import type { BrainView } from "@/screens/brain/folders.ts";
import { BrainHome } from "./brain-tab-home.tsx";

function target(item: BrainItem) {
  return { onClick: () => toast(BRAIN_WORDS.opens(item.title)) };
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
      {folder === "decisions" ? (
        <DecisionItems
          items={sample.folders.decisions}
          decided={sample.decided}
          look={look}
          target={target}
        />
      ) : (
        <BrainItems items={sample.folders[folder]} look={look} target={target} />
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
  onBack?: () => void;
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
        action={<AddWinButton onAdd={() => void add()} />}
      />
      <WinList wins={wins} />
    </>
  );
}

export function BrainPages({ start, offline }: { start: BrainSample; offline?: boolean }) {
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
      return <BrainHome sample={sample} offline={offline} onOpen={setView} />;
    case "wins":
      return <WinsPage wins={sample.wins} onAdd={addWin} onBack={goHome} />;
    case "archive":
      return (
        <>
          <PageHeader title={copy.notes.archive} onBack={goHome} />
          <BrainItems items={sample.archive} look={brainLook("projects")} target={target} />
        </>
      );
    default:
      return <FolderPage folder={view} sample={sample} onBack={goHome} />;
  }
}
