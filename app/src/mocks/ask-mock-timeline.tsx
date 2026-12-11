import { useState } from "react";
import { CheckIcon, PencilSimpleIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { Chip } from "@/components/chip/chip.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { longDate } from "@/lib/notes/model.ts";
import { line, TIMELINE, type Line } from "./ask-mock-data.ts";
import type { Go } from "./ask-mock-go.ts";
import { MockNoteAdd } from "./ask-mock-note-add.tsx";
import { MockPage } from "./ask-mock-page.tsx";
import { ASK_WORDS, HISTORY_WORDS } from "./ask-mock-words.ts";

type Step = "list" | "sheet" | "add" | "edit";
export type TimelineMock = { step?: Step; extra?: Line[]; empty?: boolean };

const NAME = "Sam Okafor";

function month(m: string) {
  return new Intl.DateTimeFormat("en-CA", { month: "long", year: "numeric" }).format(
    new Date(`${m}-15`),
  );
}

export function MockTimeline({
  step: first = "list",
  extra = [],
  empty,
  go,
}: TimelineMock & { go: Go }) {
  const [step, setStep] = useState<Step>(first);
  const [lines, setLines] = useState<Line[]>(empty ? [] : [...extra, ...TIMELINE]);
  const [picked, setPicked] = useState<Line>(TIMELINE[0]!);
  const after = lines.findIndex((l) => l.origin === "You");
  const months = [...new Set(lines.map((l) => l.date.slice(0, 7)))];

  function saved(text: string) {
    const added = line("2026-12-09", text, "You");
    setLines((now) => [added, ...now]);
    setStep("list");
    toast(ASK_WORDS.addedTo(`${copy.nav.today} and ${NAME}`), {
      action: {
        label: ASK_WORDS.undo,
        onClick: () => setLines((now) => now.filter((l) => l !== added)),
      },
    });
  }

  function edited(text: string) {
    setLines((now) => now.map((l) => (l === picked ? { ...l, text } : l)));
    setStep("list");
    toast(ASK_WORDS.edited);
  }

  function remove() {
    const before = lines;
    setLines((now) => now.filter((l) => l !== picked));
    setStep("list");
    toast(ASK_WORDS.deleted, {
      action: { label: ASK_WORDS.undo, onClick: () => setLines(before) },
    });
  }

  const chip =
    after > 0 ? (
      <Chip variant="accent" label={HISTORY_WORDS.newChip(after)} />
    ) : (
      <Chip variant="check" icon={CheckIcon} label={HISTORY_WORDS.noneNewChip} />
    );

  return (
    <MockPage
      header={
        <PageHeader
          kicker={NAME}
          title={HISTORY_WORDS.title}
          onBack={() => go("back")}
          action={
            <IconButton
              icon={PlusIcon}
              label={ASK_WORDS.addTo(NAME)}
              variant="secondary"
              onClick={() => setStep("add")}
            />
          }
        >
          {lines.length > 0 && chip}
        </PageHeader>
      }
    >
      {!lines.length && <EmptyState title={HISTORY_WORDS.empty(NAME)} />}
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
                  mark={lines.indexOf(l) < after ? ASK_WORDS.newMark : undefined}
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
        hideTitle
        closeLabel={copy.common.close}
      >
        <SheetHead title={picked.text} />
        <MenuGroups
          groups={[
            [
              {
                id: "edit",
                icon: PencilSimpleIcon,
                title: copy.common.edit,
                onClick: () => setStep("edit"),
              },
            ],
            [
              {
                id: "delete",
                icon: TrashIcon,
                title: copy.notes.delete,
                variant: "danger",
                onClick: remove,
              },
            ],
          ]}
        />
      </Sheet>
      {step === "add" && <MockNoteAdd onSave={saved} onClose={() => setStep("list")} />}
      {step === "edit" && (
        <MockNoteAdd text={picked.text} onSave={edited} onClose={() => setStep("list")} />
      )}
      <Toasts />
    </MockPage>
  );
}
