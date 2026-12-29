import type { TargetDraft } from "@/lib/notes/target-draft.ts";
import { EditPage } from "@/screens/note/edit-page.tsx";
import type { EditorSample, FieldId, SheetDraft } from "./editor-data.ts";
import { fieldView } from "./editor-fields.ts";
import { EditorTargets, EditorTodos } from "./editor-goal-lists.tsx";
import { pickOnPage } from "./editor-pickers.tsx";
import { useMockBox, useMockSave } from "./use-mock-box.ts";

export interface PageDraft extends SheetDraft {
  todos?: SheetDraft[];
  targets: TargetDraft[];
}

export function PageForm({
  sample,
  draft,
  onChange,
  onClose,
}: {
  sample: EditorSample;
  draft: PageDraft;
  onChange: (change: Partial<PageDraft>) => void;
  onClose: () => void;
}) {
  const save = useMockSave();
  const text = useMockBox({
    initial: draft.text,
    onText: (words) => change({ text: words }),
  });

  function change(next: Partial<PageDraft>) {
    onChange(next);
    save.touch();
  }

  async function openField(id: FieldId) {
    const picked = await pickOnPage(id, sample, draft.values);
    if (picked) change({ values: { ...draft.values, ...picked } });
  }

  return (
    <EditPage
      kind={sample.kindLabel}
      saveState={save.state}
      title={draft.title}
      onRename={(title) => change({ title })}
      onClose={onClose}
      properties={sample.fields.map((id) => fieldView(id, draft.values))}
      onOpen={(id) => void openField(id)}
      recording={sample.audio}
      text={text}
      hint={sample.hint}
    >
      <EditorTargets targets={draft.targets} onChange={(targets) => change({ targets })} />
      <EditorTodos todos={draft.todos ?? []} onChange={(todos) => change({ todos })} />
    </EditPage>
  );
}
