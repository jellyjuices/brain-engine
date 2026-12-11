import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import { copy } from "@/content/index.ts";
import { MockFrame } from "./resource-mock-frame.tsx";
import { ResourceText } from "./resource-mock-text.tsx";

const MAX_BYTES = 60 * 1024;

export type FlowStep = "list" | "text";

function firstWords(text: string): string {
  return text.trim().split(/\s+/).slice(0, 6).join(" ");
}

export function ResourceFlow({ start, text: startText = "" }: { start: FlowStep; text?: string }) {
  const [step, setStep] = useState<FlowStep>(start);
  const [title, setTitle] = useState("");
  const [text, setText] = useState(startText);
  const name = title.trim() || firstWords(text);

  function done() {
    if (!text.trim()) return toast(copy.toast.resourceEmpty, { tone: "error" });
    if (new Blob([text]).size > MAX_BYTES)
      return toast(copy.toast.resourceTooBig, { tone: "error" });
    void toast(copy.sort.resourceAddedTo(name));
  }

  if (step === "list")
    return (
      <MockFrame>
        <PageHeader title={copy.add.newTitle} wrap />
        <List>
          <ListRow {...kindLook("goal")} title={copy.add.goal} sub={copy.add.goalHint} chevron />
          <ListRow {...kindLook("person")} title={copy.add.person} chevron />
          <ListRow
            {...kindLook("resource")}
            title={copy.add.resource}
            sub="Paste a text or pick a .txt or .md file"
            chevron
            onClick={() => setStep("text")}
          />
        </List>
      </MockFrame>
    );

  return (
    <ResourceText
      title={title}
      text={text}
      onTitle={setTitle}
      onText={setText}
      onClose={() => setStep("list")}
      onNext={done}
    />
  );
}
