import { GearIcon, PlusIcon } from "@/components/icons/phosphor/index.ts";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { askForTodo } from "@/lib/flows/add/add-flow.ts";
import { go } from "@/lib/platform/router.ts";
import type { NotesState } from "@/lib/sync/notes-state.ts";
import type { SyncResult } from "@/lib/sync/sync.ts";
import { EmptyState } from "./empty-state.tsx";

export interface NotesEmptyStateProps {
  state: NotesState;
  onRetry: () => Promise<SyncResult>;
}

export function NotesEmptyState({ state, onRetry }: NotesEmptyStateProps) {
  const [again, setAgain] = useState(false);

  async function retry() {
    const result = await onRetry();
    setAgain(result !== "ok");
    if (result === "offline") toast(copy.states.stillOffline, { tone: "offline" });
  }

  if (state === "ready") return null;
  if (state === "loading") return <EmptyState kind="loading" />;
  if (state === "offline")
    return (
      <EmptyState
        kind="offline"
        title={copy.states.notesOfflineTitle}
        body={copy.states.notesOfflineBody}
        onRetry={retry}
        action={
          <Button variant="outlined" icon={PlusIcon} onClick={() => void askForTodo()}>
            {copy.states.addTodo}
          </Button>
        }
      />
    );
  return (
    <EmptyState
      kind="error"
      {...(again ? copy.states.notesErrorAgain : copy.states.notesError)}
      onRetry={retry}
      action={
        again && (
          <Button variant="outlined" icon={GearIcon} onClick={() => go("/settings")}>
            {copy.states.openSettings}
          </Button>
        )
      }
    />
  );
}
