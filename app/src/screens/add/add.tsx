import { useRef } from "react";
import { go } from "@/lib/platform/router.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { kindLook, type KindName } from "@/lib/notes/kinds.ts";
import { FilePicker } from "@/components/file-picker/file-picker.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { addFile } from "@/flows/create-flow.ts";
import { copy } from "@/content/index.ts";

type ChoiceId = Extract<KindName, "intake" | "goal" | "person" | "place" | "thing" | "resource">;

const CHOICES: { id: ChoiceId; label: string; hint?: string }[] = [
  { id: "intake", label: copy.nav.intake, hint: copy.add.intakeHint },
  { id: "goal", label: copy.add.goal, hint: copy.add.goalHint },
  { id: "person", label: copy.add.person },
  { id: "place", label: copy.add.place },
  { id: "thing", label: copy.add.thing },
  { id: "resource", label: copy.add.resource, hint: copy.add.resourceHint },
];

export function AddScreen() {
  const picker = useRef<HTMLInputElement>(null);

  function choose(id: ChoiceId) {
    if (id === "intake") go("/intake");
    else if (id === "resource") picker.current?.click();
    else go(`/build/${id}`);
  }

  return (
    <>
      <PageHeader title={copy.add.newTitle} wrap />
      <List>
        {CHOICES.map((c) => (
          <ListRow
            key={c.id}
            {...kindLook(c.id)}
            title={c.label}
            sub={c.hint}
            chevron
            onClick={() => choose(c.id)}
          />
        ))}
      </List>
      <FilePicker inputRef={picker} onFile={(file) => void addFile(file)} />
    </>
  );
}
