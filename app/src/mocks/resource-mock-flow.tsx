import { useRef, useState } from "react";
import { FileTextIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { TextArea } from "@/components/field/text-area.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { FilePicker } from "@/components/file-picker/file-picker.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import { copy } from "@/content/index.ts";
import { MockFrame } from "./resource-mock-frame.tsx";
import { TEXT, TITLE } from "./resource-mock-data.ts";

const MAX_BYTES = 60 * 1024;
const WAYS = ["split", "enrich", "intake"] as const;

export type FlowStep = "list" | "text" | "ways";

function firstWords(text: string): string {
  return text.trim().split(/\s+/).slice(0, 6).join(" ");
}

export function ResourceFlow({ start, text: startText = "" }: { start: FlowStep; text?: string }) {
  const ways = start === "ways";
  const [step, setStep] = useState<FlowStep>(start);
  const [title, setTitle] = useState(ways ? TITLE : "");
  const [text, setText] = useState(ways ? TEXT : startText);
  const [asks, setAsks] = useState(() => new Set<string>(["split"]));
  const picker = useRef<HTMLInputElement>(null);
  const name = title.trim() || firstWords(text);

  function next() {
    if (!text.trim()) return toast(copy.toast.resourceEmpty, { tone: "error" });
    if (new Blob([text]).size > MAX_BYTES)
      return toast(copy.toast.resourceTooBig, { tone: "error" });
    setStep("ways");
  }

  function tick(id: string) {
    const s = new Set(asks);
    if (!s.delete(id)) s.add(id);
    setAsks(s);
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

  if (step === "text")
    return (
      <MockFrame>
        <WizardStep
          title={copy.sort.resource}
          step={0}
          count={2}
          stepLabel={copy.sort.stepOf(1, 2)}
          question="Paste or type the resource"
          hint="Or pick a .txt or .md file from this device. 60 KB at most."
          backLabel={copy.common.back}
          nextLabel="Next"
          onClose={() => setStep("list")}
          onNext={next}
        >
          <div style={{ display: "grid", gap: "var(--space-md)" }}>
            <TextField
              label="Title"
              value={title}
              onChange={setTitle}
              placeholder={firstWords(text) || "Its first 6 words"}
            />
            <TextArea
              aria-label="Text"
              placeholder="Paste or type here"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <Button
              variant="outlined"
              icon={FileTextIcon}
              block
              onClick={() => picker.current?.click()}
            >
              {copy.common.pickFromDevice}
            </Button>
            <FilePicker inputRef={picker} onFile={(file) => void file.text().then(setText)} />
          </div>
        </WizardStep>
      </MockFrame>
    );

  return (
    <MockFrame>
      <WizardStep
        title={copy.sort.resource}
        step={1}
        count={2}
        stepLabel={copy.sort.stepOf(2, 2)}
        question={copy.sort.resourceHow(name)}
        hint={copy.sort.resourceHint}
        backLabel={copy.common.back}
        nextLabel={copy.sort.addResource(name)}
        onBack={() => setStep("text")}
        onClose={() => setStep("text")}
        onNext={() => void toast(copy.sort.resourceAddedTo(name))}
      >
        <List variant="ghost">
          {WAYS.map((id) => (
            <ListRow
              key={id}
              checked={asks.has(id)}
              title={copy.sort.ways[id][0]}
              sub={copy.sort.ways[id][1]}
              onClick={() => tick(id)}
            />
          ))}
        </List>
      </WizardStep>
    </MockFrame>
  );
}
