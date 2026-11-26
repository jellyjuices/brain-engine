import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";
import { SECTIONS, foundCopy, sectionOf } from "./found-check-copy.ts";
import type { Draft, FoundItem as Item, FoundSource } from "./found-check-data.ts";
import { FoundItem } from "./found-item.tsx";
import { KeepRow } from "./keep-row.tsx";
import { pickFakeSubject } from "./pick-fake-subject.tsx";

const SEND_MS = 700;

function withMoves(items: Item[], draft: Draft): Item[] {
  return items.map((i) => {
    const move = draft.moved[i.id];
    return move ? { ...i, ...move, check: false } : i;
  });
}

export function FoundCheckScreen({
  source,
  draft,
  onDraft,
  onBack,
  onConfirm,
}: {
  source: FoundSource;
  draft: Draft;
  onDraft: (draft: Draft) => void;
  onBack: () => void;
  onConfirm: (kept: Item[]) => void;
}) {
  const [busy, setBusy] = useState(false);
  const items = withMoves(source.items, draft);
  const kept = items.filter((i) => !draft.removed.includes(i.id));

  function toggle(id: string) {
    const removed = draft.removed.includes(id)
      ? draft.removed.filter((x) => x !== id)
      : [...draft.removed, id];
    onDraft({ ...draft, removed });
  }

  async function move(id: string) {
    const pick = await pickFakeSubject();
    if (!pick) return;
    onDraft({
      removed: draft.removed.filter((x) => x !== id),
      moved: { ...draft.moved, [id]: pick },
    });
  }

  function confirm() {
    if (busy) return;
    setBusy(true);
    setTimeout(() => onConfirm(kept), SEND_MS);
  }

  return (
    <WizardStep
      title={copy.inbox.sortTitle}
      step={0}
      count={1}
      stepLabel=""
      question={foundCopy.question(items)}
      hint={foundCopy.context(source)}
      backLabel={copy.common.back}
      nextLabel={foundCopy.confirm(kept)}
      nextBusy={busy}
      onClose={onBack}
      onNext={confirm}
    >
      {SECTIONS.map((section) => {
        const list = items.filter((i) => sectionOf(i) === section);
        if (list.length === 0) return null;
        return (
          <section key={section}>
            <SectionHeader
              title={foundCopy.sections[section]}
              count={list.filter((i) => !draft.removed.includes(i.id)).length}
              as="h3"
            />
            <List variant="plain">
              {list.map((item) => (
                <KeepRow
                  key={item.id}
                  label={foundCopy.keep(item.text)}
                  kept={!draft.removed.includes(item.id)}
                  onToggle={() => toggle(item.id)}
                >
                  <FoundItem item={item} source={source} onMove={() => void move(item.id)} />
                </KeepRow>
              ))}
            </List>
          </section>
        );
      })}
    </WizardStep>
  );
}
