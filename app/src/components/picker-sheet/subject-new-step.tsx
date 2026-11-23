import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { typeLook } from "@/lib/notes/kinds.ts";
import { SUBJECT_TYPES } from "@/lib/notes/types.ts";
import { copy } from "@/content/index.ts";

export interface SubjectNewStepProps {
  name: string;
  onBack: () => void;
  onSave: (type: string, name: string) => void;
}

export function SubjectNewStep({ name: start, onBack, onSave }: SubjectNewStepProps) {
  const [name, setName] = useState(start);
  const [type, setType] = useState(SUBJECT_TYPES[0] ?? "Person");
  const clean = name.trim();
  return (
    <>
      <SheetHead title={copy.sort.newSubject} onBack={onBack} />
      <TextField
        label={copy.sort.newName}
        value={name}
        onChange={setName}
        autoFocus
        autoCapitalize="words"
        onEnter={() => clean && onSave(type, clean)}
      />
      <SectionHeader title={copy.sort.newKind} as="h3" />
      <MenuGroups
        focusFirst={false}
        groups={[
          SUBJECT_TYPES.map((t) => ({
            id: t,
            ...typeLook(t),
            title: t,
            selected: t === type,
            onClick: () => setType(t),
          })),
        ]}
      />
      <SheetActions>
        <Button block disabled={!clean} onClick={() => onSave(type, clean)}>
          {copy.sort.addAndSort(clean)}
        </Button>
      </SheetActions>
    </>
  );
}
