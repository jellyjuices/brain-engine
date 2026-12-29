import { useState } from "react";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { findSubject, linkKnown, linkNotes, saveSubject } from "@/lib/flows/add/build-flow.ts";
import type { BuildKind } from "@/lib/notes/build-kinds.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { back, go } from "@/lib/platform/router.ts";

export const COUNT = 3;

export type SubjectBuildState = ReturnType<typeof useSubjectBuild>;

export function useSubjectBuild(kind: BuildKind, notes: StoredNote[]) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [day, setDay] = useState("");
  const [path, setPath] = useState("");
  const [subjects, setSubjects] = useState<Set<string>>(new Set());
  const [linked, setLinked] = useState<Set<string>>(new Set());
  const [saved, setSaved] = useState(false);
  const { busy, run } = useGuarded();
  const built = notes.find((n) => n.path === path);
  const title = built?.title ?? name.trim();
  const chosen = notes.filter((n) => subjects.has(n.path));

  function leave() {
    if (path) go(noteHref(path), true);
    else back();
  }

  function forward() {
    if (step < COUNT - 1) setStep(step + 1);
    else leave();
  }

  async function saveName(): Promise<boolean> {
    if (!saved && !(await saveSubject(kind, name.trim(), day || undefined))) return false;
    setSaved(true);
    const made = await findSubject(kind, name.trim());
    if (made) setPath(made.path);
    return made !== null;
  }

  async function advance(): Promise<boolean> {
    if (step === 0) return saveName();
    if (step === 1) return linkKnown(path, chosen);
    return linkNotes(path, [...linked], title);
  }

  function next() {
    void run(
      async () => {
        const ok = await advance();
        if (ok) forward();
        return ok && step === COUNT - 1;
      },
      { stayBusy: Boolean },
    );
  }

  return {
    step,
    busy,
    name,
    setName,
    day,
    setDay,
    built,
    title,
    chosen,
    subjects,
    setSubjects,
    linked,
    setLinked,
    leave,
    forward,
    next,
  };
}
