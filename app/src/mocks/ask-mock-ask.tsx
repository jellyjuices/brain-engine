import { useState } from "react";
import { flushSync } from "react-dom";
import { MagnifyingGlassIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AskAnswer } from "./ask-mock-answer.tsx";
import { AskComposer } from "./ask-mock-composer.tsx";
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

const SCREEN = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-lg)",
  minHeight: "calc(100dvh - 12rem)",
} as const;

const CENTRE = {
  flex: 1,
  display: "flex",
  flexDirection: "column",
  justifyContent: "center",
} as const;

const DOCK = {
  position: "sticky",
  bottom: 0,
  marginTop: "auto",
  paddingBlock: "var(--space-md)",
  background: "var(--background-primary)",
} as const;

const ASKED = {
  alignSelf: "flex-end",
  maxWidth: "80%",
  margin: 0,
  padding: "var(--space-sm) var(--space-md)",
  borderRadius: "var(--radius-lg)",
  background: "var(--background-secondary)",
} as const;

function moved(change: () => void) {
  if (!document.startViewTransition) return change();
  document.startViewTransition(() => flushSync(change));
}

export function MockAsk({ text = "", start = "empty", done = "answer", go }: AskMock & { go: Go }) {
  const [asked, setAsked] = useState<string[]>(start === "empty" || start === "off" ? [] : [text]);
  const [draft, setDraft] = useState(start === "empty" ? text : "");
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

  function send() {
    moved(() => {
      setAsked((now) => [...now, draft.trim()]);
      setDraft("");
      setState("working");
    });
  }

  const composer = (
    <AskComposer value={draft} busy={state === "working"} onChange={setDraft} onSend={send} />
  );

  return (
    <MockPage header={header}>
      <div style={SCREEN}>
        {!asked.length ? (
          <div style={CENTRE}>{composer}</div>
        ) : (
          <>
            {asked.map((q, i) => (
              <section
                key={i}
                style={{ display: "flex", flexDirection: "column", gap: "var(--space-md)" }}
              >
                <p style={ASKED}>{q}</p>
                <AskAnswer
                  state={i === asked.length - 1 && state !== "empty" ? state : "answer"}
                  onRetry={() => setState("working")}
                />
              </section>
            ))}
            <div style={DOCK}>{composer}</div>
          </>
        )}
      </div>
    </MockPage>
  );
}
