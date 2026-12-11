import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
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

  useEffect(() => {
    if (state !== "off") return;
    toast(ASK_WORDS.askOff, { tone: "error" });
    go("find");
  }, [state, go]);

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
                  state={
                    i === asked.length - 1 && state !== "empty" && state !== "off"
                      ? state
                      : "answer"
                  }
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
