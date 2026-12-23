import { CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { NEW_VERSION, OLD_VERSION } from "./update-data.ts";
import styles from "./update-mock.module.css";
import { UpdateSteps } from "./update-steps.tsx";
import { UpdateVersionRow } from "./update-version-row.tsx";
import { UPDATE_WORDS as W } from "./update-words.ts";
import type { UpdateMockState } from "./use-update-mock.ts";

function TryAgain({ title, sub, onRetry }: { title: string; sub?: string; onRetry: () => void }) {
  return (
    <div className={styles.section}>
      <List>
        <ListRow title={title} sub={sub} />
      </List>
      <Button variant="outlined" block onClick={onRetry}>
        {copy.states.tryAgain}
      </Button>
    </div>
  );
}

function VersionRows({ state }: { state: UpdateMockState }) {
  function openNotes() {
    state.setNotesOpen(true);
  }

  return (
    <List>
      {state.view === "ready" && (
        <ListRow title={W.ready} sub={W.readyHint(NEW_VERSION)} chevron onClick={openNotes} />
      )}
      {state.view === "done" && (
        <ListRow
          title={W.updated(NEW_VERSION)}
          sub={W.updatedHint}
          end={<Icon icon={CheckIcon} />}
          chevron
          onClick={openNotes}
        />
      )}
      <UpdateVersionRow state={state} />
    </List>
  );
}

function OneRow({ title, sub, busy }: { title: string; sub?: string; busy?: boolean }) {
  return (
    <List>
      <ListRow title={title} sub={sub} busy={busy} />
    </List>
  );
}

export function UpdateHomeServer({ state }: { state: UpdateMockState }) {
  switch (state.view) {
    case "loading":
      return <OneRow title={copy.states.loading(W.theVersion)} busy />;
    case "error":
      return <TryAgain title={copy.states.errorTitle(W.theVersion)} onRetry={state.load} />;
    case "offline":
      return <OneRow title={copy.states.offlineTitle} sub={W.offline} />;
    case "git":
      return <OneRow title={W.version(state.version)} sub={W.gitCheckout} />;
    case "running":
      return <UpdateSteps step={state.step} slow={state.slow} />;
    case "failed":
      return (
        <TryAgain
          title={W.failed}
          sub={W.failedHint(W.failedReason, OLD_VERSION)}
          onRetry={state.update}
        />
      );
    case "appFailed":
      return (
        <TryAgain title={W.appFailed} sub={W.appFailedHint(NEW_VERSION)} onRetry={state.retryApp} />
      );
    default:
      return <VersionRows state={state} />;
  }
}
