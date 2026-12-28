import { NoteMissing } from "./note-missing.tsx";
import { useLeaving } from "./use-leaving.ts";

export function NoteAbsent({ path, onBack }: { path: string; onBack?: () => void }) {
  const leaving = useLeaving(path);
  return leaving ? null : <NoteMissing path={path} onBack={onBack} />;
}
