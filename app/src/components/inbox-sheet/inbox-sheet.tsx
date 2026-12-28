import { useState } from "react";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { InboxDoneStep } from "./inbox-done-step.tsx";
import { InboxSubjectStep } from "./inbox-subject-step.tsx";
import { InboxMenu } from "./inbox-menu.tsx";
import { InboxWhenStep } from "./inbox-when-step.tsx";
import { copy } from "@/content/index.ts";

export type InboxResult =
  | { kind: "sort"; into: string; when: string; done?: boolean; happened?: string }
  | { kind: "archive" }
  | { kind: "open" };

export type InboxStep = "menu" | "about" | "when" | "done";

export interface InboxStepProps {
  item: StoredNote;
  finish: Finish<InboxResult>;
  show: (step: InboxStep) => void;
}

export interface InboxKnown {
  into?: string;
  when?: string;
}

interface InboxSheetProps {
  item: StoredNote;
  start: InboxStep;
  known: InboxKnown;
  finish: Finish<InboxResult>;
}

function InboxSheet({ item, start, known, finish }: InboxSheetProps) {
  const [step, setStep] = useState<InboxStep>(start);
  const [into, setInto] = useState(known.into ?? "");
  const [happened, setHappened] = useState<string | null>(null);
  function show(next: InboxStep) {
    if (next === "menu") setHappened(null);
    setStep(next);
  }
  function place(path: string, said: string | null) {
    if (said !== null)
      return finish({ kind: "sort", into: path, when: "today", done: true, happened: said });
    if (known.when) return finish({ kind: "sort", into: path, when: known.when });
    setInto(path);
    setStep("when");
  }
  function askAbout(said: string | null) {
    if (known.into) return place(known.into, said);
    setHappened(said);
    setStep("about");
  }
  const props = { item, finish, show };
  if (step === "done") return <InboxDoneStep {...props} onDone={askAbout} />;
  if (step === "about")
    return <InboxSubjectStep {...props} onPick={(path) => place(path, happened)} />;
  if (step === "when") return <InboxWhenStep {...props} into={into} now={todayIso()} />;
  return <InboxMenu {...props} show={(next) => (next === "about" ? askAbout(null) : show(next))} />;
}

const NOTHING_KNOWN: InboxKnown = {};

export function inboxSheet(
  item: StoredNote,
  start: InboxStep = "menu",
  known: InboxKnown = NOTHING_KNOWN,
): Promise<InboxResult | null> {
  const { into, when } = known;
  const placed = start === "about" && into;
  if (placed && when) return Promise.resolve({ kind: "sort", into, when });
  return openSheet<InboxResult>(copy.inbox.sortTitle, (finish) => (
    <InboxSheet item={item} start={placed ? "when" : start} known={known} finish={finish} />
  ));
}
