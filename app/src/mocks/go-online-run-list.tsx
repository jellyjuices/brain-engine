import { Stepper, type StepState } from "@/components/stepper/stepper.tsx";
import type { RunItem } from "./go-online-data.ts";
import { GoOnlineProblem } from "./go-online-problem.tsx";
import type { MockRun } from "./go-online-run.ts";
import styles from "./go-online-mock.module.css";

export interface GoOnlineRunListProps {
  label: string;
  items: RunItem[];
  run: MockRun;
}

function stateOf(at: number, run: MockRun): StepState {
  if (at < run.done) return "done";
  if (at > run.done || !run.started) return "waiting";
  return run.failed ? "failed" : "busy";
}

export function GoOnlineRunList({ label, items, run }: GoOnlineRunListProps) {
  const steps = items.map(({ title, problem }, at) => {
    const state = stateOf(at, run);
    return { title, state, detail: state === "failed" && <GoOnlineProblem {...problem} /> };
  });
  return (
    <div className={styles.steps}>
      <Stepper label={label} steps={steps} />
    </div>
  );
}
