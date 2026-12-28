import { CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import { MODEL_SERVER, MODELS } from "./runner-data.ts";
import type { RunnerState } from "./use-runner.ts";
import styles from "./setup-mock.module.css";

function NoModel({ state }: { state: RunnerState }) {
  const empty = state.search === "noModels";
  return (
    <EmptyState
      size="sm"
      title={empty ? `${MODEL_SERVER} has no models` : "No model found on your home server"}
      body={
        empty
          ? `Add a model in ${MODEL_SERVER}, then look again. Or use Claude.`
          : "Start your model server, then look again. Or use Claude."
      }
      action={
        <SheetActions>
          <Button variant="outlined" onClick={state.lookAgain}>
            Look again
          </Button>
          <Button variant="outlined" onClick={() => toast("The example setup opens here")}>
            See an example setup
          </Button>
          <Button variant="outlined" onClick={() => state.setRunner("claude")}>
            Use Claude
          </Button>
        </SheetActions>
      }
    />
  );
}

export function RunnerModel({ state }: { state: RunnerState }) {
  if (state.search === "looking")
    return (
      <List>
        <ListRow title="Looking for a model on your home server" busy />
      </List>
    );
  if (state.search !== "found") return <NoModel state={state} />;
  return (
    <>
      <p className={styles.note}>Found {MODEL_SERVER} on your home server. Pick a model.</p>
      <List label="Models">
        {MODELS.map((model) => (
          <ListRow
            key={model}
            title={model}
            end={
              model === state.model && (
                <>
                  <Icon icon={CheckIcon} />
                  <span className={visually.hidden}>Picked</span>
                </>
              )
            }
            onClick={() => state.setModel(model)}
          />
        ))}
      </List>
    </>
  );
}
