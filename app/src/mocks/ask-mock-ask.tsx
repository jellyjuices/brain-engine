import { useState } from "react";
import { MagnifyingGlassIcon, SparkleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { TextArea } from "@/components/field/text-area.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { AskAnswer } from "./ask-mock-answer.tsx";
import type { Answering } from "./ask-mock-data.ts";
import type { Go } from "./ask-mock-go.ts";
import { MockPage } from "./ask-mock-page.tsx";
import { useAnswering } from "./ask-mock-use-answering.ts";
import { ASK_WORDS } from "./ask-mock-words.ts";

export type AskMock = {
  text?: string;
  start?: Answering | "empty" | "off";
  done?: Answering;
};

export function MockAsk({ text = "", start = "empty", done = "answer", go }: AskMock & { go: Go }) {
  const [value, setValue] = useState(text);
  const [state, setState] = useAnswering<"empty" | "off">(start, done);
  const header = <PageHeader title={ASK_WORDS.title} onBack={() => go("back")} />;

  if (state === "off")
    return (
      <MockPage header={header}>
        <EmptyState
          title={ASK_WORDS.askOff}
          body={ASK_WORDS.askOffBody}
          action={
            <Button variant="outlined" icon={MagnifyingGlassIcon} onClick={() => go("find")}>
              {ASK_WORDS.toFind}
            </Button>
          }
        />
      </MockPage>
    );

  return (
    <MockPage header={header}>
      <Panel label={ASK_WORDS.title}>
        <TextArea
          rows={3}
          value={value}
          placeholder={ASK_WORDS.placeholder}
          aria-label={ASK_WORDS.placeholder}
          onChange={(e) => setValue(e.target.value)}
        />
      </Panel>
      <Button
        block
        icon={SparkleIcon}
        disabled={!value.trim()}
        busy={state === "working"}
        onClick={() => setState("working")}
      >
        {ASK_WORDS.send}
      </Button>
      {state !== "empty" && <AskAnswer state={state} onRetry={() => setState("working")} />}
    </MockPage>
  );
}
