import { PencilSimpleIcon } from "@phosphor-icons/react";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { openEditor } from "@/flows/edit-flow.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { areaLabel } from "@/lib/design/area-mix.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { fetchGoal } from "@/lib/sync/goals-api.ts";
import { renameGoal } from "@/flows/goal-fields-flow.ts";
import { GoalBody } from "./goal-body.tsx";
import styles from "./goal.module.css";
import { copy } from "@/content/index.ts";

export function GoalScreen() {
  const { rest } = useRoute();
  const { loaded: goal, retry } = useLoaded(() => fetchGoal(rest), rest);
  const notes = useNotes();
  const ready = goal.kind === "ready" ? goal.data : undefined;
  return (
    <>
      <PageHeader
        title={ready?.title}
        kicker={ready?.parent ? copy.goals.subKicker : copy.goals.kicker}
        fallback="/goals"
        areas={ready?.areas}
        onRename={ready && ((title) => void renameGoal(ready, title))}
        titleLabel={copy.goals.fields.edit(copy.goals.fields.name)}
        action={
          ready && (
            <IconButton
              icon={PencilSimpleIcon}
              label={copy.goals.edit(ready.title)}
              onClick={() => openEditor(ready.path)}
            />
          )
        }
      >
        {ready && ready.areas.length > 0 && (
          <div className={styles.areas}>
            <Chips>
              {ready.areas.map((a) => (
                <Chip
                  key={a}
                  label={areaLabel(a)}
                  areas={[a]}
                  onClick={() => go(noteHref(`areas/${a}.md`))}
                />
              ))}
            </Chips>
          </div>
        )}
      </PageHeader>
      {goal.kind === "loading" && <EmptyState kind="loading" what={copy.goals.whatOne} />}
      {goal.kind === "offline" && (
        <EmptyState kind="offline" title={copy.goals.offlineTitle} body={copy.goals.offlineBody} />
      )}
      {goal.kind === "error" && (
        <EmptyState kind="error" what={copy.goals.whatOne} onRetry={retry} />
      )}
      {goal.kind === "missing" && (
        <EmptyState title={copy.goals.missingTitle} body={copy.goals.missingBody} />
      )}
      {ready && <GoalBody goal={ready} notes={notes} />}
    </>
  );
}
