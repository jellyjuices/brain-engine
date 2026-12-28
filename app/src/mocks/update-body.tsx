import { Button } from "@/components/button/button.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { StepRows } from "./step-rows.tsx";
import { NEW_VERSION, UPDATE_NOTES, UPDATE_STEPS } from "./update-data.ts";
import type { UpdateState } from "./use-update.ts";
import styles from "./setup-mock.module.css";

function UpdateEnd({ update }: { update: UpdateState }) {
  const { run, failure, retry } = update;
  if (run.failed && failure)
    return (
      <>
        <div role="alert">
          <p>{failure.title}</p>
          <p className={styles.error}>{failure.reason}</p>
        </div>
        <Button block onClick={retry}>
          {copy.states.tryAgain}
        </Button>
      </>
    );
  if (run.done)
    return (
      <>
        <p role="status">Your home server has {NEW_VERSION}. Reload to use it on this device.</p>
        <Button block onClick={() => toast("The app reloads here")}>
          Reload
        </Button>
      </>
    );
  return (
    <p className={styles.note}>
      You can leave this page. Brain is offline for a moment while your home server restarts.
    </p>
  );
}

export function UpdateBody({ update }: { update: UpdateState }) {
  if (!update.started)
    return (
      <>
        <Markdown src={UPDATE_NOTES} path="" />
        <Button block onClick={update.start}>
          {copy.settings.update}
        </Button>
      </>
    );
  return (
    <>
      <StepRows label="Update steps" steps={UPDATE_STEPS} run={update.run} />
      <UpdateEnd update={update} />
    </>
  );
}
