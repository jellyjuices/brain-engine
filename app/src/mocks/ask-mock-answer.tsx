import { SparkleIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { typeLook } from "@/lib/notes/kinds.ts";
import { niceDate, noteHref } from "@/lib/notes/model.ts";
import { ANSWER, SOURCES, type Answering } from "./ask-mock-data.ts";
import { ASK_WORDS } from "./ask-mock-words.ts";

const BIG = {
  margin: 0,
  fontSize: "var(--font-size-body-3xl)",
  fontWeight: 400,
  lineHeight: "var(--font-leading-snug)",
  textWrap: "pretty",
} as const;

const CARD = {
  display: "flex",
  flexDirection: "column",
  gap: "var(--space-sm)",
  padding: "var(--space-lg)",
  borderRadius: "var(--radius-lg)",
  background: "var(--background-accent-soft)",
} as const;

const LABEL = {
  display: "flex",
  alignItems: "center",
  gap: "var(--space-xs)",
  margin: 0,
  color: "var(--text-accent)",
  fontSize: "var(--font-size-body-sm)",
  fontWeight: 500,
} as const;

export function AskAnswer({ state, onRetry }: { state: Answering; onRetry: () => void }) {
  if (state === "working")
    return (
      <List>
        <ListRow title={ASK_WORDS.working} busy />
      </List>
    );
  if (state === "failed")
    return (
      <EmptyState
        size="sm"
        title={ASK_WORDS.failed}
        body={ASK_WORDS.failedBody}
        action={
          <Button variant="outlined" size="sm" onClick={onRetry}>
            {ASK_WORDS.tryAgain}
          </Button>
        }
      />
    );
  if (state === "none")
    return <p style={{ ...BIG, color: "var(--text-secondary)" }}>{ASK_WORDS.noAnswer}</p>;
  return (
    <section aria-live="polite">
      <div style={CARD}>
        <p style={LABEL}>
          <Icon icon={SparkleIcon} />
          {ASK_WORDS.generated}
        </p>
        <p style={BIG}>{ANSWER}</p>
      </div>
      <SectionHeader title={ASK_WORDS.sources} count={SOURCES.length} />
      <List>
        {SOURCES.map((s) => (
          <ListRow
            key={s.path}
            {...typeLook(s.type)}
            href={noteHref(s.path)}
            title={s.title}
            clamp
            sub={`${niceDate(s.date)} · ${s.line}`}
          />
        ))}
      </List>
    </section>
  );
}
