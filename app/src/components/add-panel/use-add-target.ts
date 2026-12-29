import { useState } from "react";
import { useReturnFocus } from "@/hooks/use-return-focus.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { getNote } from "@/lib/storage/store.ts";
import type { Mode } from "./add-mode.ts";
import type { AddRequest } from "./add-request.ts";
import { useAddRequests } from "./use-add-requests.ts";

export function useAddTarget(onOpen: (mode: Mode) => void) {
  const [target, setTarget] = useState<AddRequest | null>(null);
  const [about, setAbout] = useState<StoredNote | null>(null);
  const { rememberOpener, returnFocus } = useReturnFocus();

  useAddRequests(async (request) => {
    const opener = document.activeElement;
    const subject = request.about ? await getNote(request.about) : undefined;
    if (request.about && !subject) return;
    rememberOpener(opener);
    setTarget(request);
    setAbout(subject ?? null);
    if (request.kinds) onOpen("open");
    else onOpen(subject ? "note" : "todo");
  });

  function clear() {
    setTarget(null);
    setAbout(null);
  }

  return { target, about, setAbout, clear, returnFocus };
}
