import { AddInput } from "@/components/add-input/add-input.tsx";
import { DayStep } from "@/components/calendar/day-step.tsx";
import { TextToolbar } from "@/components/live-input/text-toolbar.tsx";
import { LinkStep } from "@/components/picker-sheet/link-step.tsx";
import { PropertyList } from "@/components/property-list/property-list.tsx";
import { TodoEditStep } from "@/components/todo-sheet/todo-edit-step.tsx";
import { copy } from "@/content/index.ts";
import { dateText } from "@/lib/notes/insert.ts";
import { linkTo } from "@/lib/notes/link-choices.ts";
import { editProperty } from "@/lib/notes/properties.ts";
import { useEditForm, type EditFormProps } from "./use-edit-form.ts";
import styles from "./edit-sheet.module.css";

type Form = ReturnType<typeof useEditForm>;

function EditFieldStep({ form, thing }: { form: Form; thing: EditFormProps["thing"] }) {
  const { step } = form;
  if (step.id === "edit") return null;
  if (step.id === "day")
    return (
      <DayStep
        title={copy.notes.insertDate}
        onPick={(day) => form.leaveDay(dateText(day))}
        onBack={() => form.leaveDay(null)}
      />
    );
  if (step.id === "link")
    return (
      <LinkStep
        notes={thing.links}
        onPick={(note) => form.pickField({ link: linkTo(note) })}
        onBack={form.showEdit}
      />
    );
  return (
    <TodoEditStep
      id={step.id}
      title={form.name}
      path={thing.path}
      values={form.draft.values}
      onPick={form.pickField}
      onBack={form.showEdit}
    />
  );
}

export function EditForm(props: EditFormProps) {
  const { thing } = props;
  const form = useEditForm(props);
  const { title, text } = form;
  const hasText = thing.hint !== undefined;
  return (
    <>
      <div hidden={form.step.id !== "edit"} className={styles.editForm}>
        <div className={styles.title} onFocus={() => form.setInTitle(true)}>
          <AddInput
            ref={title.box}
            variant="secondary"
            size="lg"
            words={{ label: copy.notes.editTitle, hint: copy.add.name }}
            enterHint={hasText ? "next" : "done"}
            onEnter={form.next}
            {...title.words.events}
          />
          {form.needsName && (
            <p role="alert" className={styles.needsName}>
              {copy.notes.needsName}
            </p>
          )}
        </div>
        {hasText && (
          <div className={styles.text} onFocus={() => form.setInTitle(false)}>
            <AddInput
              ref={text.box}
              variant="secondary"
              words={{ label: copy.notes.editNote, hint: thing.hint ?? "" }}
              {...text.words.events}
            />
          </div>
        )}
        <PropertyList
          properties={thing.fields.map((id) => editProperty(id, form.draft.values))}
          onOpen={form.openField}
        />
        <TextToolbar
          text={form.active}
          className={styles.bar}
          list={thing.shape !== "todo"}
          actions={{ ...form.active.actions, list: text.actions.list }}
          save={{ onSave: form.save, disabled: !form.name }}
        />
      </div>
      <EditFieldStep form={form} thing={thing} />
    </>
  );
}
