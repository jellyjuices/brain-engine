import { useRef, type ReactNode } from "react";
import { AddToolbar, type AddToolbarActions } from "@/components/add-panel/add-toolbar.tsx";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { useCaretAboveBar } from "./use-caret-above-bar.ts";
import type { TextBox } from "./use-note-text.ts";

export interface TextToolbarProps {
  text: TextBox;
  className?: string;
  list?: boolean;
  actions?: AddToolbarActions;
  save?: { onSave: () => void; disabled?: boolean };
  end?: ReactNode;
}

export function TextToolbar({
  text,
  className,
  list,
  actions = text.actions,
  save,
  end,
}: TextToolbarProps) {
  const bar = useRef<HTMLDivElement>(null);
  useCaretAboveBar(bar);
  return (
    <div ref={bar} className={className}>
      <AddToolbar
        variant="secondary"
        list={list}
        actions={actions}
        pressed={text.pressed}
        drawer={<MentionDrawer mentions={text.words.mentions} />}
        save={save}
        end={end}
      />
    </div>
  );
}
