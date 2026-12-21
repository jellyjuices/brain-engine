import clsx from "clsx";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { TARGETS_WORDS, type Rung } from "./targets-data.ts";
import styles from "./targets-mock.module.css";

export function Ladder({ rungs, onHit }: { rungs: Rung[]; onHit?: (rung: Rung) => void }) {
  const next = rungs.findIndex((rung) => !rung.doneAt);
  return (
    <ol className={styles.ladder} aria-label="Targets">
      {rungs.map((rung, i) => {
        const done = Boolean(rung.doneAt);
        const isNext = i === next;
        const body = (
          <>
            <span className={styles.mark}>
              {done ? (
                <Checkbox checked label={rung.text} />
              ) : (
                <span className={isNext ? styles.ring : styles.dot} />
              )}
            </span>
            <span className={styles.text}>{rung.text}</span>
            {done && <span className={styles.date}>{rung.doneAt}</span>}
            {isNext && <span className={styles.nextTag}>{TARGETS_WORDS.next}</span>}
          </>
        );
        const tone = done ? styles.isDone : isNext ? styles.isNext : styles.isLater;
        return (
          <li key={rung.text}>
            {isNext ? (
              <button
                type="button"
                className={clsx(styles.rung, tone)}
                onClick={() => onHit?.(rung)}
              >
                {body}
              </button>
            ) : (
              <div className={clsx(styles.rung, tone)}>{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}
