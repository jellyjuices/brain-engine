import { useRef, useState } from "react";
import type { EditorSaved } from "./add-editor.tsx";
import { writeAdd, type AddPlace } from "./write-add.ts";

export function useAddSave(place: AddPlace, onSaved: () => void, onEmpty: () => void) {
  const [busy, setBusy] = useState(false);
  const reader = useRef<(() => EditorSaved) | null>(null);

  async function save() {
    const saved = reader.current?.();
    if (!saved?.text) return onEmpty();
    setBusy(true);
    try {
      if (await writeAdd(saved, place)) onSaved();
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    if (!busy) void save();
  }

  return { busy, reader, submit };
}
