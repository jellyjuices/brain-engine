import { WarningIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { useElapsed } from "@/hooks/use-elapsed.ts";
import type { UpdateRead, UpdateStep } from "@/lib/sync/update-api.ts";
import { homeView } from "@/lib/sync/update-view.ts";
import styles from "./settings.module.css";
import { UpdateSteps } from "./update-steps.tsx";
import type { UpdateState } from "./use-update.ts";
import { VersionRows } from "./version-rows.tsx";

export const RESTART_SLOW_MS = 120_000;

function RunningSteps({ to, step }: { to: string; step: UpdateStep }) {
  const slow = useElapsed(step === "restart", RESTART_SLOW_MS);
  return <UpdateSteps to={to} step={step} slow={slow} />;
}

function Failure({ title, hint, onRetry }: { title: string; hint?: string; onRetry: () => void }) {
  return (
    <div className={styles.failure}>
      <List>
        <ListRow
          variant="danger"
          icon={WarningIcon}
          title={
            <>
              {title}
              {hint && <span className={styles.failureHint}>{hint}</span>}
            </>
          }
        />
      </List>
      <Button variant="outlined" block onClick={onRetry}>
        {copy.common.tryAgain}
      </Button>
    </div>
  );
}

function LoadedServer({ read, update }: { read: UpdateRead; update: UpdateState }) {
  const view = homeView(read);
  switch (view.kind) {
    case "running":
      return <RunningSteps to={view.to} step={view.step} />;
    case "failed":
      return (
        <Failure
          title={copy.settings.updateFailed}
          hint={view.hint}
          onRetry={() => update.update(view.to)}
        />
      );
    case "appFailed":
      return (
        <Failure
          title={copy.settings.appFailed}
          hint={view.hint}
          onRetry={() => update.retryApp(view.to)}
        />
      );
    default:
      return <VersionRows view={view} read={read} update={update} />;
  }
}

export function HomeServer({ update }: { update: UpdateState }) {
  const { loaded, starting } = update;
  if (starting) return <RunningSteps to={starting.to} step={starting.step} />;
  switch (loaded.kind) {
    case "ready":
      return <LoadedServer read={loaded.data} update={update} />;
    case "loading":
      return (
        <List>
          <ListRow title={copy.states.loading(copy.settings.theVersion)} busy />
        </List>
      );
    case "offline":
      return (
        <List>
          <ListRow title={copy.states.offlineTitle} sub={copy.settings.versionOffline} />
        </List>
      );
    default:
      return (
        <Failure title={copy.states.errorTitle(copy.settings.theVersion)} onRetry={update.retry} />
      );
  }
}
