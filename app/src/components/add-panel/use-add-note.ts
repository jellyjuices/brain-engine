import { useRef, type Dispatch, type SetStateAction } from "react";
import { pickSubject } from "@/lib/flows/add/create-flow.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import type { Mode } from "./add-mode.ts";

export function useAddNote(
  about: StoredNote | null,
  setAbout: (subject: StoredNote) => void,
  setMode: Dispatch<SetStateAction<Mode>>,
) {
  const picking = useRef(false);

  return async function note() {
    if (about) return setMode("note");
    if (picking.current) return;
    picking.current = true;
    try {
      const picked = await pickSubject();
      if (!picked) return;
      setAbout(picked);
      setMode((current) => (current === "open" ? "note" : current));
    } finally {
      picking.current = false;
    }
  };
}
