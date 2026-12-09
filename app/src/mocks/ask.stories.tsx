import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useState, type ReactNode } from "react";
import { CheckIcon, FileTextIcon, PencilSimpleLineIcon } from "@phosphor-icons/react";
import { AddSurface } from "@/components/add-panel/add-surface.tsx";
import { useAddPanel } from "@/components/add-panel/use-add-panel.ts";
import add from "@/components/add-panel/add-panel.module.css";
import { Button } from "@/components/button/button.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { SearchInput } from "@/components/field/search-input.tsx";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { SubjectCard } from "@/components/subject-card/subject-card.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { longDate, niceDate, noteHref, type StoredNote } from "@/lib/notes/model.ts";
import type { Card } from "@/lib/notes/card-types.ts";
import { FindResults } from "@/screens/find/find-results.tsx";
import find from "@/screens/find/find.module.css";
import tabs from "@/shell/tab-bar/tab-bar.module.css";

type Origin = "You" | "Helper" | "File";
type Line = { date: string; text: string; note: string; path: string; origin: Origin };

const SAM = "people/Sam Okafor.md";
const line = (date: string, text: string, origin: Origin, note = "Sam Okafor", path = SAM) => ({
  date,
  text,
  origin,
  note,
  path,
});
const stored = (path: string, title: string, type: string, body: string): StoredNote => ({
  path,
  title,
  type,
  body,
  description: "",
  tags: [],
  status: "active",
  modified: "2026-12-06",
  meta: {},
  hash: path,
});

const NOTES = [
  stored(
    SAM,
    "Sam Okafor",
    "person",
    "Friend from university.\n\n- 2026-11-28 Wants a small party",
  ),
  stored("things/Passport.md", "Passport", "thing", "- 2026-11-20 Renewed, new one in 4 weeks"),
  stored(
    "journal/2026-11-20.md",
    "Nov 20",
    "journal",
    "Sent the passport form at the post office.",
  ),
];

const CARD: Card = {
  subject: {
    path: SAM,
    title: "Sam Okafor",
    type: "person",
    description: "Friend from university.",
  },
  todo: [{ text: "Buy Sam a gift", path: SAM, noteTitle: "Sam Okafor", due: "2026-12-18" }],
  next: { date: "2026-12-19", text: "Sam's party at Lena's place", path: SAM },
  history: [{ date: "2026-12-06", text: "Party moved to Sat Dec 19 at Lena's place.", path: SAM }],
  relations: [],
  related: [],
};

const DIGEST: Line[] = [
  line("2026-12-06", "Party moved to Sat Dec 19, 7 pm, at Lena's place.", "Helper"),
  line("2026-11-28", "Wants a small party this year, at home.", "You"),
  line(
    "2026-11-14",
    "Talked to Lena about a party for Sam.",
    "You",
    "Nov 14",
    "journal/2026-11-14.md",
  ),
  line(
    "2026-10-30",
    "Party on Dec 12 at The Bellwoods, 8 pm.",
    "File",
    "Party invite",
    "sources/i.md",
  ),
];

const CHANGED: Line[] = [
  line("2026-12-07", "Sam is now vegetarian.", "Helper"),
  DIGEST[0]!,
  line("2026-12-02", "New address: 41 Grace St.", "File"),
  DIGEST[1]!,
  line("2026-11-14", "Likes the Raptors. Does not like surprise parties.", "You"),
  DIGEST[3]!,
  line("2026-10-03", "Started a new job at the library.", "You"),
  line("2026-09-21", "Birthday is Dec 12.", "You"),
];

function Frame({ q, children }: { q: string; children: ReactNode }) {
  return (
    <div style={{ maxWidth: "var(--layout-max-width)" }}>
      <PageHeader title="Find" />
      <SearchInput
        value={q}
        placeholder="Find notes and to-dos"
        autoFocus={false}
        onChange={() => {}}
      />
      <div className={find.results}>{children}</div>
    </div>
  );
}

const sub = (l: Line) => `${niceDate(l.date)} · ${l.note}`;

function LineList({ lines, title }: { lines: Line[]; title: (l: Line) => string }) {
  return (
    <List>
      {lines.map((l) => (
        <ListRow key={l.text} href={noteHref(l.path)} title={title(l)} clamp sub={sub(l)} />
      ))}
    </List>
  );
}

type Helper = "off" | "before" | "working" | "answer" | "failed";
const CLAIMS = [
  { ...DIGEST[0]!, claim: "Sat Dec 19 at 7 pm, at Lena's place." },
  { ...DIGEST[3]!, claim: "The first plan was Dec 12 at The Bellwoods." },
];

function Ask({ helper }: { helper: Helper }) {
  const [state, setState] = useState(helper);
  useEffect(() => {
    if (state !== "working") return;
    const timer = setTimeout(() => setState("answer"), 2000);
    return () => clearTimeout(timer);
  }, [state]);
  return (
    <Frame q="when is Sam's party?">
      <SubjectCard card={CARD} heading />
      {state === "answer" && (
        <>
          <SectionHeader title="Answer" />
          <LineList lines={CLAIMS} title={(l) => CLAIMS.find((c) => c.text === l.text)!.claim} />
        </>
      )}
      <SectionHeader
        title="What the notes say"
        count={DIGEST.length}
        action={
          <Button variant="ghost" size="sm" href="#">
            What changed
          </Button>
        }
      />
      <LineList lines={DIGEST} title={(l) => l.text} />
      {(state === "before" || state === "working") && (
        <Button
          variant="outlined"
          block
          busy={state === "working"}
          onClick={() => setState("working")}
        >
          {state === "working" ? "Getting an answer" : "Get an answer"}
        </Button>
      )}
      {state === "failed" && (
        <EmptyState
          size="sm"
          title="No answer this time"
          body="The lines above are what the notes say."
          action={
            <Button variant="outlined" size="sm" onClick={() => setState("working")}>
              Try again
            </Button>
          }
        />
      )}
    </Frame>
  );
}

function NoteAdd({ onSave, onClose }: { onSave: (text: string) => void; onClose: () => void }) {
  const real = useAddPanel();
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const save = () => {
    const text = real.reader.current?.().text;
    if (text) onSave(text);
    else onClose();
  };
  const panel = { ...real, mode: "note" as const, about: NOTES[0]!, editing: true, submit: save };
  useEffect(() => {
    requestAnimationFrame(() => real.box.current?.focus());
  }, [real.box]);
  return (
    <nav className={tabs.tabbar} style={{ position: "fixed", insetInline: 0, bottom: 0 }}>
      <span />
      <span />
      <div ref={setHost} className={add.addPanel} data-mode="note">
        <button type="button" className={add.addScrim} aria-label="Close" onClick={onClose} />
        <AddSurface panel={panel} host={host} />
        <button type="button" className={add.addMain} aria-label="Save" onClick={save}>
          <KindIcon name="other" icon={CheckIcon} size="lg" variant="secondary" />
          <span className={add.label}>Add</span>
        </button>
      </div>
    </nav>
  );
}

type Step = "list" | "sheet" | "add";

function Changed({ start, extra = [] }: { start: Step; extra?: Line[] }) {
  const [step, setStep] = useState<Step>(start);
  const [lines, setLines] = useState<Line[]>([...extra, ...CHANGED]);
  const [picked, setPicked] = useState<Line>(CHANGED[0]!);
  const after = lines.findIndex((l) => l.origin === "You");
  const months = [...new Set(lines.map((l) => l.date.slice(0, 7)))];
  const month = (m: string) =>
    new Intl.DateTimeFormat("en-CA", { month: "long", year: "numeric" }).format(
      new Date(`${m}-15`),
    );
  function saved(text: string) {
    const added = line("2026-12-09", text, "You");
    setLines((now) => [added, ...now]);
    setStep("list");
    toast("Added to Sam Okafor", {
      action: { label: "Undo", onClick: () => setLines((now) => now.filter((l) => l !== added)) },
    });
  }
  return (
    <div style={{ maxWidth: "var(--layout-max-width)" }}>
      <PageHeader kicker="Sam Okafor" title="What changed" onBack={() => {}}>
        {after > 0 ? (
          <Chip variant="accent" label={`${after} since you last wrote`} />
        ) : (
          <Chip variant="check" icon={CheckIcon} label="Nothing new since you last wrote" />
        )}
      </PageHeader>
      {months.map((m) => {
        const rows = lines.filter((l) => l.date.startsWith(m));
        return (
          <section key={m}>
            <SectionHeader title={month(m)} count={rows.length} />
            <List>
              {rows.map((l) => (
                <ListRow
                  key={`${l.date}${l.text}`}
                  title={l.text}
                  clamp
                  sub={longDate(l.date)}
                  end={l.origin}
                  mark={lines.indexOf(l) < after ? "Since you last wrote" : undefined}
                  onClick={() => {
                    setPicked(l);
                    setStep("sheet");
                  }}
                />
              ))}
            </List>
          </section>
        );
      })}
      <Sheet
        open={step === "sheet"}
        onOpenChange={(open) => !open && setStep("list")}
        title={picked.text}
        header={
          <SheetHead context={`${picked.origin} · ${longDate(picked.date)}`} title={picked.text} />
        }
        closeLabel="Close"
      >
        <MenuGroups
          groups={[
            [
              {
                id: "now",
                icon: PencilSimpleLineIcon,
                title: "Not what I think now",
                onClick: () => setStep("add"),
              },
              {
                id: "note",
                icon: FileTextIcon,
                title: `View in ${picked.note}`,
                onClick: () => setStep("list"),
              },
            ],
          ]}
        />
      </Sheet>
      {step === "add" && <NoteAdd onSave={saved} onClose={() => setStep("list")} />}
      <Toasts />
    </div>
  );
}

const meta = { title: "Mocks/Ask", parameters: { layout: "padded" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

export const A1PlainSearch: Story = {
  render: () => (
    <Frame q="passport">
      <FindResults q="passport" notes={NOTES} remote={null} />
    </Frame>
  ),
};
export const B1QuestionHelperOff: Story = { render: () => <Ask helper="off" /> };
export const B2HelperOnBefore: Story = { render: () => <Ask helper="before" /> };
export const B3HelperOnWorking: Story = { render: () => <Ask helper="working" /> };
export const B4HelperOnAnswer: Story = { render: () => <Ask helper="answer" /> };
export const B5HelperOnFailed: Story = { render: () => <Ask helper="failed" /> };
export const C1WhatChanged: Story = { render: () => <Changed start="list" /> };
export const C2NotWhatIThinkNowSheet: Story = { render: () => <Changed start="sheet" /> };
export const C3NoteAboutSam: Story = { render: () => <Changed start="add" /> };
export const C4AfterTheAdd: Story = {
  render: () => (
    <Changed start="list" extra={[line("2026-12-09", "Sam eats fish again, not meat.", "You")]} />
  ),
};
