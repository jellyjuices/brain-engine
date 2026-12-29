import { useEffect } from "react";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { isGoalPath, noteEditHref, noteHref } from "@/lib/notes/model.ts";
import { back, go } from "@/lib/platform/router.ts";
import { folderOfNote } from "@/screens/brain/folders.ts";
import { NoteSplit } from "@/screens/brain/note-split.tsx";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { NoteRead } from "./note-read.tsx";
import { RawTalk } from "./raw-talk.tsx";

export function NoteScreen() {
  const { rest: path, params } = useRoute();
  const notes = useNotes();
  const { split } = useDesktopLayout();
  const editing = params.has("edit");
  const note = notes?.find((n) => n.path === path);
  const goal = isGoalPath(path);
  const leave = goal || (editing && !!notes && !note);

  useEffect(() => {
    if (leave) go(goal && editing ? noteEditHref(path) : noteHref(path), true);
  }, [leave, goal, editing, path]);

  if (leave) return null;
  if (path.startsWith("sources/intake/"))
    return <RawTalk key={path} path={path} onBack={() => back()} />;
  const folder = split ? folderOfNote(path) : undefined;
  if (folder) return <NoteSplit folder={folder} path={path} editing={editing} />;
  return <NoteRead key={path} path={path} editing={editing} onBack={() => back()} />;
}
