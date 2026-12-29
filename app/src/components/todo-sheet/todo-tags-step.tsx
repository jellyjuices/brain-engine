import { useEffect, useState } from "react";
import { TagPicker } from "@/components/tag-picker/tag-picker.tsx";
import { copy } from "@/content/index.ts";
import { rawLineOf } from "@/lib/flows/todos/line-flow.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { knownTags } from "@/lib/notes/tag-order.ts";
import { tagsInLine } from "@shared/tags/index.ts";
import type { TodoStepProps } from "./todo-menu.tsx";

export function TodoTagsStep({ todo, finish, show }: TodoStepProps) {
  const notes = useNotes();
  const [lineTags, setLineTags] = useState<string[] | null>(null);

  useEffect(() => {
    let live = true;
    void rawLineOf(todo).then((line) => {
      if (live) setLineTags(line ? tagsInLine(line).map((t) => t.word) : []);
    });
    return () => {
      live = false;
    };
  }, [todo]);

  if (notes === null || lineTags === null) return null;

  const tags = knownTags(notes);

  return (
    <TagPicker
      title={copy.line.tags}
      tags={tags}
      picked={lineTags}
      onBack={() => show("menu")}
      onSave={(picked) => finish({ kind: "tags", picked })}
    />
  );
}
