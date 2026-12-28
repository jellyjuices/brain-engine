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
import { useKnownRow } from "./use-known-row.ts";

export interface SortRunRow {
  path: string;
  text: string;
  serverInto?: string;
}

export interface SortRunActions {
  sortToGuess: (row: SortRunRow, guess: StoredNote, when: string) => void;
  pick: (row: SortRunRow, pick: SubjectPick, when: string) => void;
  remove: (row: SortRunRow) => void;
  details: (row: SortRunRow) => void;
}

type SortTarget = { guess: StoredNote } | { pick: SubjectPick };

export interface SortRunPage {
  start: number;
  onNext: () => void;
}

export interface SortRunBodyProps {
  rows: SortRunRow[];
  notes: StoredNote[];
  subjects: SearchItem<StoredNote>[];
  actions: SortRunActions;
  finish?: Finish<true>;
  page?: SortRunPage;
}

function applyTarget(actions: SortRunActions, r: SortRunRow, t: SortTarget, when: string) {
  if ("guess" in t) actions.sortToGuess(r, t.guess, when);
  else actions.pick(r, t.pick, when);
}

function shownTarget(
  target: SortTarget | null,
  skipMenu: boolean,
  note: StoredNote | null | undefined,
): SortTarget | null {
  if (target) return target;
  return skipMenu && note ? { guess: note } : null;
}

export function SortRunBody({ rows, notes, subjects, actions, finish, page }: SortRunBodyProps) {
  const [counted, setIndex] = useState(0);
  const index = page?.start ?? counted;
  const [step, setStep] = useState<"menu" | "pick">("menu");
  const [target, setTarget] = useState<SortTarget | null>(null);
  const liveNotes = useNotes() ?? notes;
  const row = rows[index];
  const guess = row ? bestHome(liveNotes, row.text, row.serverInto) : undefined;
  const mayAuto = step === "menu" && !page;
  const known = useKnownRow(row, liveNotes, index, mayAuto, !!target, (note, when) => {
    if (!row) return;
    actions.sortToGuess(row, note, when);
    advance();
  });

  function advance() {
    setTarget(null);
    if (page) {
      page.onNext();
    } else if (index + 1 < rows.length) {
      setIndex(index + 1);
      setStep("menu");
    } else {
      finish?.(true);
    }
  }

  function then(act: (r: SortRunRow) => void) {
    if (!row) return;
    act(row);
    advance();
  }

  function choose(t: SortTarget) {
    const when = known.when;
    if (when) then((r) => applyTarget(actions, r, t, when));
    else setTarget(t);
  }

  if (!row || known.auto) return null;
  const shown = shownTarget(target, known.skipMenu, known.note);
  if (shown)
    return (
      <SortRunDateStep
        now={todayIso()}
        onBack={() => {
          if (!target) setStep("pick");
          setTarget(null);
        }}
        onPick={(when) => then((r) => applyTarget(actions, r, shown, when))}
      />
    );
  if (step === "pick")
    return (
      <SubjectPickerBody
        title={copy.sort.pickSubject}
        items={subjects}
        onBack={() => setStep("menu")}
        onPick={(pick) => choose({ pick })}
      />
    );
  return (
    <SortRunMenu
      text={row.text}
      guess={guess}
      position={index + 1}
      total={rows.length}
      focusFirst={!page}
      onGuess={() => guess && choose({ guess })}
      onElse={() => setStep("pick")}
      onSkip={advance}
      onDetails={() => {
        actions.details(row);
        finish?.(true);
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
