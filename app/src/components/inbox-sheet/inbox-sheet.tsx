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

interface InboxSheetProps {
  item: StoredNote;
  start: InboxStep;
  finish: Finish<InboxResult>;
}

function InboxSheet({ item, start, finish }: InboxSheetProps) {
  const [step, setStep] = useState<InboxStep>(start);
  const [into, setInto] = useState("");
  const [happened, setHappened] = useState<string | null>(null);
  function show(next: InboxStep) {
    if (next === "menu") setHappened(null);
    setStep(next);
  }
  const props = { item, finish, show };
  if (step === "done")
    return (
      <InboxDoneStep
        {...props}
        onDone={(said) => {
          setHappened(said);
          setStep("about");
        }}
      />
    );
  if (step === "about")
    return (
      <InboxSubjectStep
        {...props}
        onPick={(path) => {
          if (happened !== null)
            return finish({ kind: "sort", into: path, when: "today", done: true, happened });
          setInto(path);
          setStep("when");
        }}
      />
    );
  if (step === "when") return <InboxWhenStep {...props} into={into} now={todayIso()} />;
  return <InboxMenu {...props} />;
}

export function inboxSheet(
  item: StoredNote,
  start: InboxStep = "menu",
): Promise<InboxResult | null> {
  return openSheet<InboxResult>(copy.inbox.sortTitle, (finish) => (
    <InboxSheet item={item} start={start} finish={finish} />
  ));
}
