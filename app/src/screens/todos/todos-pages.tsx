import { useMemo, type ReactNode } from "react";
import clsx from "clsx";
import type { TodoView } from "@shared/todos/index.ts";
import { useTodoPages } from "./use-todo-pages.ts";
import styles from "./todos.module.css";

const BASE = { "-1": "0%", "0": "-33.3333%", "1": "-66.6667%" };

export interface TodoPagesProps {
  views: readonly TodoView[];
  view: TodoView;
  onViewChange: (next: TodoView) => void;
  render: (view: TodoView, current: boolean) => ReactNode;
  children: ReactNode;
}

export function TodoPages({ views, view, onViewChange, render, children }: TodoPagesProps) {
  const { swipe, offset, leaving, peek, settled } = useTodoPages(views, view, onViewChange);
  const index = views.indexOf(view);
  const last = peek ? views[index - 1] : undefined;
  const next = peek ? views[index + 1] : undefined;
  const side = leaving && views.indexOf(leaving) > index ? "1" : "-1";
  const transform = `translateX(calc(${BASE[leaving ? side : "0"]} + ${offset ?? 0}px))`;

  const lastPage = useMemo(() => last && render(last, false), [last, render]);
  const page = useMemo(() => render(view, true), [view, render]);
  const nextPage = useMemo(() => next && render(next, false), [next, render]);

  return (
    <div className={styles.swipeArea} {...swipe}>
      {children}
      <div className={styles.viewport}>
        <div
          key={view}
          className={clsx(styles.track, offset !== null && styles.isDragging)}
          style={{ transform }}
          onTransitionEnd={(e) => {
            if (e.target === e.currentTarget && e.propertyName === "transform") settled();
          }}
        >
          <div className={styles.slot} aria-hidden inert>
            {lastPage}
          </div>
          <div className={styles.slot}>{page}</div>
          <div className={styles.slot} aria-hidden inert>
            {nextPage}
          </div>
        </div>
      </div>
    </div>
  );
}
