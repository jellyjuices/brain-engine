import { NoteMissing } from "./note-missing.tsx";
import { useLeaving } from "./use-leaving.ts";

export function NoteAbsent({ path }: { path: string }) {
  const leaving = useLeaving(path);
  return leaving ? null : <NoteMissing path={path} />;
}
