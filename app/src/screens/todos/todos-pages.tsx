import type { ReactNode } from "react";
import clsx from "clsx";
import type { TodoView } from "@shared/todos/index.ts";
import styles from "./todos.module.css";

const BASE: Record<string, string> = {
  "-1": "0%",
  "0": "-33.3333%",
  "1": "-66.6667%",
};

export interface TodoPagesProps {
  views: readonly TodoView[];
  view: TodoView;
  offset: number | null;
  leaving: TodoView | null;
  peek: boolean;
  onSettled: () => void;
  render: (view: TodoView, current: boolean) => ReactNode;
}

export function TodoPages({
  views,
  view,
  offset,
  leaving,
  peek,
  onSettled,
  render,
}: TodoPagesProps) {
  const idx = views.indexOf(view);
  const leavingIdx = leaving !== null ? views.indexOf(leaving) : idx;
  const dir = leavingIdx > idx ? 1 : leavingIdx < idx ? -1 : 0;
  const transform = `translateX(calc(${BASE[String(dir)]} + ${offset ?? 0}px))`;

  const prev = idx > 0 ? views[idx - 1] : null;
  const next = idx < views.length - 1 ? views[idx + 1] : null;

  return (
    <div className={styles.viewport}>
      <div
        key={view}
        className={clsx(styles.track, offset !== null && styles.isDragging)}
        style={{ transform }}
        onTransitionEnd={(e) => {
          if (e.target === e.currentTarget && e.propertyName === "transform") {
            onSettled();
          }
        }}
      >
        <div className={styles.slot} aria-hidden inert>
          {peek && prev !== null ? render(prev, false) : null}
        </div>
        <div className={styles.slot}>{render(view, true)}</div>
        <div className={styles.slot} aria-hidden inert>
          {peek && next !== null ? render(next, false) : null}
        </div>
      </div>
    </div>
  );
}
