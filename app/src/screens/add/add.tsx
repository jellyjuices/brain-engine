import { go, HOME } from "@/lib/platform/router.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { addGoal } from "@/lib/flows/goals/add-goal-flow.ts";
import { kindLook, type KindName } from "@/lib/notes/kinds.ts";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { useIntakeNext } from "@/hooks/use-intake-next.ts";
import { copy } from "@/content/index.ts";
import { intakeHint } from "./intake-hint.ts";

type ChoiceId = Extract<KindName, "intake" | "goal" | "person" | "place" | "thing" | "resource">;

const CHOICES: { id: ChoiceId; label: string; hint?: string }[] = [
  { id: "intake", label: copy.nav.intake },
  { id: "goal", label: copy.add.goal, hint: copy.add.goalHint },
  { id: "person", label: copy.add.person },
  { id: "place", label: copy.add.place },
  { id: "thing", label: copy.add.thing },
  { id: "resource", label: copy.add.resource, hint: copy.add.resourceHint },
];

export function AddScreen() {
  const { result } = useIntakeNext();

  function choose(id: ChoiceId) {
    if (id === "intake") go("/intake");
    else if (id === "resource") go("/resource");
    else if (id === "goal") void addGoal();
    else go(`/build/${id}`);
  }

  return (
    <>
      <PageHeader title={copy.add.newTitle} fallback={HOME} wrap />
      <List>
        {CHOICES.map((c) => (
          <ListRow
            key={c.id}
            {...kindLook(c.id)}
            title={c.label}
            sub={c.id === "intake" ? intakeHint(result) : c.hint}
            chevron
            onClick={() => choose(c.id)}
          />
        ))}
      </List>
    </>
  );
}
