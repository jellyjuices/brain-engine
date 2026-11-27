import { useEffect, useRef, useState } from "react";
import type { GoalView } from "@shared/todos/index.ts";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { toolPressed } from "@/components/add-panel/tool-pressed.ts";
import { Button } from "@/components/button/button.tsx";
import { pickDate } from "@/components/calendar/pick-date.tsx";
import { useLiveText } from "@/components/live-input/use-live-text.ts";
import { MentionSuggestions } from "@/components/mention-suggestions/mention-suggestions.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { saveGoalDetails } from "@/flows/goal-fields-flow.ts";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { linksAsNames, namesAsLinks } from "@/lib/notes/link-names.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { pickLink } from "@/lib/notes/pick-link.ts";
import styles from "./goal.module.css";
import { copy } from "@/content/index.ts";

interface GoalDetailsEditorProps {
  goal: GoalView;
  notes: StoredNote[];
  onClose: () => void;
}

const noTags: string[] = [];

export function GoalDetailsEditor({ goal, notes, onClose }: GoalDetailsEditorProps) {
  const box = useRef<HTMLDivElement>(null);
  const [seed] = useState(() => linksAsNames(goal.notes, goal.path, notes));
  const [text, setText] = useState(goal.notes);
  const { busy, run } = useGuarded();
  const words = useLiveText({
    box,
    from: goal.path,
    blocks: "note",
    initial: seed.text,
    names: seed.names,
    tags: noTags,
    setTags: () => {},
    pick: pickLink,
    kinds: null,
    onChange: (markdown) => setText(namesAsLinks(markdown, goal.path, words.names(), notes)),
  });
  const { mentions } = words;
  const changed = text.trim() !== goal.notes.trim();

  useEffect(() => {
    requestAnimationFrame(() => box.current?.focus());
  }, []);

  async function leave() {
    if (changed) {
      const answer = await confirmSheet(copy.goals.fields.leaveTitle, copy.goals.fields.leaveBody, [
        { id: "keep", label: copy.goals.fields.keepEditing },
        { id: "leave", label: copy.goals.fields.leave, variant: "outlined" },
      ]);
      if (answer !== "leave") return;
    }
    onClose();
  }

  function save() {
    void run(async () => {
      const target = { path: goal.path, base: goal.hash ?? "" };
      if (await saveGoalDetails(target, text, goal.title)) onClose();
    });
  }

  return (
    <div className={styles.details}>
      <AddInput
        ref={box}
        variant="secondary"
        words={{ label: copy.goals.fields.details, hint: copy.goals.fields.detailsHint }}
        {...words.events}
      />
      <AddToolbar
        variant="secondary"
        actions={{ ...words, date: () => words.insertFrom(pickDate) }}
        pressed={toolPressed(words)}
        drawer={
          mentions.kind &&
          mentions.suggestions.length > 0 && (
            <MentionSuggestions
              kind={mentions.kind}
              suggestions={mentions.suggestions}
              onPick={mentions.pick}
            />
          )
        }
        end={null}
      />
      <div className={styles.detailsActions}>
        <Button variant="outlined" onClick={() => void leave()}>
          {copy.common.cancel}
        </Button>
        <Button busy={busy} disabled={!changed} onClick={save}>
          {copy.common.save}
        </Button>
      </div>
    </div>
  );
}
