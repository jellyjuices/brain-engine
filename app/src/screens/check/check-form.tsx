import { ArrowClockwiseIcon } from "@/components/icons/phosphor/index.ts";
import type { Group } from "@shared/groups/index.ts";
import { Button } from "@/components/button/button.tsx";
import { CarePanel } from "@/components/care-panel/care-panel.tsx";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import {
  keepFound,
  moveOf,
  openProposals,
  pickFoundSubject,
  readAgain,
} from "@/lib/flows/inbox/found-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { activeGoals } from "@/lib/notes/active-goals.ts";
import {
  aimedAt,
  checkItems,
  movedTo,
  onePlace,
  sourceLine,
  toggled,
} from "@/lib/notes/found-check.ts";
import { SECTIONS, sectionCounts, sectionOf } from "@/lib/notes/found-rows.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { careOn } from "@/lib/platform/care.ts";
import { back } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";
import { CheckSection } from "./check-section.tsx";
import { pickFoundPlace } from "./found-place-sheet.tsx";
import { useCheckDraft } from "./use-check-draft.ts";

export function CheckForm({ group, notes }: { group: Group; notes: StoredNote[] }) {
  const [draft, setDraft] = useCheckDraft(group);
  const { busy, run } = useGuarded();
  const items = checkItems(group, draft, notes);
  const kept = items.filter((i) => i.kept);

  async function move(id: string) {
    const item = items.find((i) => i.id === id);
    if (item?.kind !== "todo" || !item.aimed) {
      const subject = await pickFoundSubject(notes);
      if (subject) setDraft(movedTo(draft, id, subject));
      return;
    }
    const goals = activeGoals(notes);
    const pick = await pickFoundPlace(openProposals(notes), goals, item.toward ?? "");
    if (!pick) return;
    if ("goal" in pick) setDraft(aimedAt(draft, id, pick.goal));
    else setDraft(movedTo(draft, id, moveOf(notes, pick)));
  }

  return (
    <WizardStep
      title={copy.inbox.sortTitle}
      step={0}
      count={1}
      stepLabel=""
      question={copy.found.title(sectionCounts(items))}
      hint={sourceLine(group, notes)}
      action={
        <Button
          variant="secondary"
          icon={ArrowClockwiseIcon}
          disabled={busy}
          onClick={() => void run(() => readAgain(group))}
        >
          {copy.found.readAgain}
        </Button>
      }
      backLabel={copy.common.back}
      nextLabel={copy.found.button(kept.length, onePlace(items))}
      nextBusy={busy}
      onClose={() => back()}
      onNext={() => void run(() => keepFound(group, draft, items))}
    >
      {group.care && careOn() && <CarePanel title={copy.care.title} />}
      {SECTIONS.map((section) => (
        <CheckSection
          key={section}
          title={copy.found.sections[section]}
          items={items.filter((i) => sectionOf(i.kind) === section)}
          onToggle={(id) => setDraft(toggled(draft, id))}
          onMove={(id) => void move(id)}
        />
      ))}
    </WizardStep>
  );
}
