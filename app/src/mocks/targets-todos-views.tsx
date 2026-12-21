import { Button } from "@/components/button/button.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { TARGETS_WORDS as W } from "./targets-data.ts";
import { TodoGoal } from "./targets-todos.tsx";
import {
  LOOSE_AFTER,
  LOOSE_TODOS,
  RUNGS_HIT_AFTER,
  RUNGS_HIT_BEFORE,
  RUNGS_TODOS,
  TODOS_WORDS as T,
} from "./targets-todos-data.ts";
import styles from "./targets-mock.module.css";

const NEXT = "Bench 205 lb";

export function T5View() {
  return <TodoGoal rungs={RUNGS_TODOS} loose={LOOSE_TODOS} open={[NEXT]} showRule />;
}

export function T6View() {
  return (
    <div className={styles.frame}>
      <p className={styles.label}>{T.closed}</p>
      <TodoGoal rungs={RUNGS_TODOS} loose={[]} open={[]} />
      <p className={styles.label}>{T.open}</p>
      <TodoGoal rungs={RUNGS_TODOS} loose={[]} open={[NEXT, "Bench 225 lb"]} />
    </div>
  );
}

export function T7View() {
  return (
    <TodoGoal
      rungs={RUNGS_TODOS}
      loose={LOOSE_TODOS}
      open={[NEXT]}
      rungHint={T.landsIn(NEXT)}
      looseHint={T.landsLoose}
    />
  );
}

function ConfirmSheet() {
  return (
    <div className={styles.sheet}>
      <SheetHead title={W.hitTitle} />
      <p className={styles.sheetBody}>{T.hitBody(NEXT)}</p>
      <p className={styles.sheetBody}>{T.stillOpen("Book a trainer")}</p>
      <SheetActions>
        <Button>{W.hitYes}</Button>
        <Button variant="outlined">{W.hitNo}</Button>
      </SheetActions>
    </div>
  );
}

export function T8View() {
  return (
    <div className={styles.frame}>
      <p className={styles.label}>{T.step1}</p>
      <TodoGoal
        rungs={RUNGS_HIT_BEFORE}
        loose={LOOSE_TODOS}
        open={[NEXT]}
        onHit={() => undefined}
      />
      <p className={styles.label}>{T.step2}</p>
      <ConfirmSheet />
      <p className={styles.label}>{T.step3}</p>
      <TodoGoal
        rungs={RUNGS_HIT_AFTER}
        loose={LOOSE_AFTER}
        open={[]}
        gain={1}
        extra={<p className={styles.line}>{T.wentTo("Book a trainer")}</p>}
      />
    </div>
  );
}
