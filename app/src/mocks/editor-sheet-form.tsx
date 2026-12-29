import type { EditThing } from "@/components/edit-sheet/use-edit-form.ts";
import type { EditorSample } from "./editor-data.ts";
import { SAMPLE_NOTES } from "./editor-fields.ts";
import { sampleLinks } from "./editor-sheet-step.tsx";

export function sheetThing(sample: EditorSample): EditThing {
  const { shape, kindLabel, title, hint, fields } = sample;
  return {
    shape,
    kindLabel,
    path: "mock/editor.md",
    notes: SAMPLE_NOTES,
    links: sampleLinks(title),
    fields: fields.filter((id) => id !== "why"),
    hint,
  };
}
