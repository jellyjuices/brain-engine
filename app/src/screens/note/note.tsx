import { useEffect } from "react";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { isGoalPath, noteEditHref, noteHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { NoteRead } from "./note-read.tsx";
import { RawTalk } from "./raw-talk.tsx";

export function NoteScreen() {
  const { rest: path, params } = useRoute();
  const notes = useNotes();
  const editing = params.has("edit");
  const note = notes?.find((n) => n.path === path);
  const goal = isGoalPath(path);
  const leave = goal || (editing && !!notes && !note);

  useEffect(() => {
    if (leave) go(goal && editing ? noteEditHref(path) : noteHref(path), true);
  }, [leave, goal, editing, path]);

  if (leave) return null;
  if (path.startsWith("sources/intake/")) return <RawTalk key={path} path={path} />;
  return <NoteRead path={path} editing={editing} />;
}
