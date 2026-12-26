import { useEffect } from "react";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { isGoalPath, noteHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { NoteRead } from "./note-read.tsx";
import { RawTalk } from "./raw-talk.tsx";

export function NoteScreen() {
  const { rest: path, params } = useRoute();
  const notes = useNotes();
  const editing = params.has("edit");
  const note = notes?.find((n) => n.path === path);
  const goal = !editing && isGoalPath(path);
  const leave = goal || (editing && !!notes && !note);

  useEffect(() => {
    if (leave) go(noteHref(path), true);
  }, [leave, path]);

  if (goal || leave) return null;
  if (path.startsWith("sources/intake/")) return <RawTalk key={path} path={path} />;
  return <NoteRead path={path} editing={editing} />;
}
