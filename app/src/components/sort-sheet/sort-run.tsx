import { useState } from "react";
import {
  SubjectPickerBody,
  type SubjectPick,
} from "@/components/picker-sheet/subject-picker-sheet.tsx";
import type { SearchItem } from "@/components/search-list/search-list.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { bestHome } from "@/lib/notes/home-guess.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { SortRunMenu } from "./sort-run-menu.tsx";
import { SortRunDateStep } from "./sort-run-date-step.tsx";

export interface SortRunRow {
  path: string;
  text: string;
  day?: string;
  serverInto?: string;
}

export interface SortRunActions {
  sortToGuess: (row: SortRunRow, guess: StoredNote, when: string) => void;
  pick: (row: SortRunRow, pick: SubjectPick, when: string) => void;
  remove: (row: SortRunRow) => void;
  details: (row: SortRunRow) => void;
}

type SortTarget = { guess: StoredNote } | { pick: SubjectPick };

interface BodyProps {
  rows: SortRunRow[];
  notes: StoredNote[];
  subjects: SearchItem<StoredNote>[];
  actions: SortRunActions;
  finish: Finish<true>;
}

function SortRunBody({ rows, notes, subjects, actions, finish }: BodyProps) {
  const [index, setIndex] = useState(0);
  const [step, setStep] = useState<"menu" | "pick">("menu");
  const [target, setTarget] = useState<SortTarget | null>(null);
  const liveNotes = useNotes() ?? notes;
  const row = rows[index];
  const guess = row ? bestHome(liveNotes, row.text, row.serverInto) : undefined;

  function advance() {
    setTarget(null);
    if (index + 1 < rows.length) {
      setIndex(index + 1);
      setStep("menu");
    } else {
      finish(true);
    }
  }

  function then(act: (r: SortRunRow) => void) {
    if (!row) return;
    act(row);
    advance();
  }

  function skip() {
    advance();
  }

  function send(to: SortTarget, when: string) {
    then((r) =>
      "guess" in to ? actions.sortToGuess(r, to.guess, when) : actions.pick(r, to.pick, when),
    );
  }

  function aim(to: SortTarget) {
    if (row?.day) send(to, row.day);
    else setTarget(to);
  }

  if (!row) return null;
  if (target)
    return (
      <SortRunDateStep
        now={todayIso()}
        onBack={() => setTarget(null)}
        onPick={(when) => send(target, when)}
      />
    );
  if (step === "pick")
    return (
      <SubjectPickerBody
        title={copy.sort.pickSubject}
        items={subjects}
        onBack={() => setStep("menu")}
        onPick={(pick) => aim({ pick })}
      />
    );
  return (
    <SortRunMenu
      text={row.text}
      guess={guess}
      position={index + 1}
      total={rows.length}
      onGuess={() => guess && aim({ guess })}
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
