import { CheckCircleIcon } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import {
  SubjectPickerBody,
  type SubjectPick,
} from "@/components/picker-sheet/subject-picker-sheet.tsx";
import type { SearchItem } from "@/components/search-list/search-list.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { bestHome } from "@/lib/notes/home-guess.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { SortRunMenu } from "./sort-run-menu.tsx";
import styles from "./sort-run.module.css";

const DONE_MS = 900;

export interface SortRunRow {
  path: string;
  text: string;
  serverInto?: string;
}

export interface SortRunActions {
  sortToGuess: (row: SortRunRow, guess: StoredNote) => void;
  pick: (row: SortRunRow, pick: SubjectPick) => void;
  remove: (row: SortRunRow) => void;
  details: (row: SortRunRow) => void;
}

interface BodyProps {
  rows: SortRunRow[];
  notes: StoredNote[];
  subjects: SearchItem<StoredNote>[];
  actions: SortRunActions;
  finish: Finish<true>;
}

function SortRunBody({ rows, notes, subjects, actions, finish }: BodyProps) {
  const [index, setIndex] = useState(0);
  const [skipped, setSkipped] = useState(0);
  const [step, setStep] = useState<"menu" | "pick" | "done">("menu");
  const liveNotes = useNotes() ?? notes;
  const row = rows[index];
  const guess = row ? bestHome(liveNotes, row.text, row.serverInto) : undefined;

  useEffect(() => {
    if (step !== "done") return;
    const timer = setTimeout(() => finish(true), DONE_MS);
    return () => clearTimeout(timer);
  }, [step, finish]);

  function advance(skippedNow: number) {
    if (index + 1 < rows.length) {
      setIndex(index + 1);
      setStep("menu");
    } else if (skippedNow === 0) setStep("done");
    else finish(true);
  }

  function then(act: (r: SortRunRow) => void) {
    if (!row) return;
    act(row);
    advance(skipped);
  }

  function skip() {
    setSkipped(skipped + 1);
    advance(skipped + 1);
  }

  if (step === "done" || !row)
    return (
      <div className={styles.done} role="status" aria-label={copy.sort.allSorted}>
        <CheckCircleIcon weight="fill" aria-hidden />
      </div>
    );
  if (step === "pick")
    return (
      <SubjectPickerBody
        title={copy.sort.pickSubject}
        items={subjects}
        onBack={() => setStep("menu")}
        onPick={(picked) => then((r) => actions.pick(r, picked))}
      />
    );
  return (
    <SortRunMenu
      text={row.text}
      guess={guess}
      position={index + 1}
      total={rows.length}
      onGuess={() => guess && then((r) => actions.sortToGuess(r, guess))}
      onElse={() => setStep("pick")}
      onSkip={skip}
      onDetails={() => {
        actions.details(row);
        finish(true);
      }}
      onDelete={() => then(actions.remove)}
    />
  );
}

export function sortRunSheet(
  rows: SortRunRow[],
  notes: StoredNote[],
  subjects: SearchItem<StoredNote>[],
  actions: SortRunActions,
): Promise<true | null> {
  return openSheet<true>(copy.inbox.sortTitle, (finish) => (
    <SortRunBody rows={rows} notes={notes} subjects={subjects} actions={actions} finish={finish} />
  ));
}
