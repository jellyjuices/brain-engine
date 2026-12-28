import type { ReactNode } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { isGoalPath } from "@/lib/notes/model.ts";
import { back } from "@/lib/platform/router.ts";
import { GoalItem } from "@/screens/goals/goal-item.tsx";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { RawTalk } from "@/screens/note/raw-talk.tsx";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import styles from "./find.module.css";

export function FoundItem({ path }: { path: string }) {
  const { split } = useDesktopLayout();
  const onBack = split ? undefined : () => back("/find");
  if (isGoalPath(path)) return <GoalItem key={path} path={path} onBack={onBack} />;
  if (path.startsWith("sources/intake/")) return <RawTalk key={path} path={path} />;
  return <NoteRead key={path} path={path} />;
}

export function QuestionItem({ q, children }: { q: string; children: ReactNode }) {
  return (
    <>
      <PageHeader title={q} />
      {children}
    </>
  );
}

export function FirstResultPlace() {
  return (
    <div className={styles.center}>
      <EmptyState title={copy.notes.findFirst} />
    </div>
  );
}
