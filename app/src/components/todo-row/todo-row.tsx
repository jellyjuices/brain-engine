import { LinkText } from "@/components/link-text/link-text.tsx";
import { InlineText } from "@/components/markdown/inline-text.tsx";
import { inline } from "@/lib/notes/markdown.ts";
import type { Priority } from "@shared/line/index.ts";
import clsx from "clsx";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import type { Icon } from "@phosphor-icons/react";
import type { WhenChipProps } from "../when-chip/when-chip.tsx";
import { TodoRowActions, type TodoRowAction } from "./todo-row-actions.tsx";
import { TodoRowMeta, hasMeta } from "./todo-row-meta.tsx";
import { useLongPress } from "@/hooks/use-long-press.ts";
import { OWN_SWIPE } from "@/hooks/use-tab-swipe.ts";
import { useSwipe } from "./use-swipe.ts";
import styles from "./todo-row.module.css";

export type TodoRowProps = {
  title: string;
  linksFrom?: string;
  tag?: string;
  tagIcon?: Icon;
  tagTint?: string;
  areas?: string[];
  when?: WhenChipProps;
  people?: string[];
  priority?: Priority;
  goal?: string;
  goalAreas?: string[];
  check?: boolean;
  checkLabel?: string;
  from?: string;
  markLabels?: { people?: string; goal?: string; from?: string };
  start?: ReactNode;
  actions?: TodoRowAction[];
  checked?: boolean;
  disabled?: boolean;
  pressed?: boolean;
  current?: boolean;
  defaultSwiped?: boolean;
  onOpen?: () => void;
  onMenu?: () => void;
};

const noActions: TodoRowAction[] = [];

function isMenuKey(e: KeyboardEvent) {
  return e.key === "ContextMenu" || (e.shiftKey && e.key === "F10");
}

export function TodoRow(props: TodoRowProps) {
  const { title, linksFrom, start, actions = noActions, checked, disabled } = props;
  const { pressed, current, defaultSwiped, onOpen, onMenu } = props;
  const startTray = useRef<HTMLDivElement>(null);
  const endTray = useRef<HTMLDivElement>(null);
  const startActions = actions.filter((a) => a.side === "start");
  const endActions = actions.filter((a) => a.side === "end");
  const swipeable = !disabled && actions.length > 0;
  const measure = useCallback(
    () => ({
      start: startTray.current?.offsetWidth ?? 0,
      end: endTray.current?.offsetWidth ?? 0,
    }),
    [],
  );
  const swipe = useSwipe(measure, !swipeable);
  const menu = disabled ? undefined : onMenu;
  const hold = useLongPress(menu);

  const openSwipe = swipe.open;
  useLayoutEffect(() => {
    if (defaultSwiped) openSwipe("end");
  }, [defaultSwiped, openSwipe]);

  function run(fn: () => void) {
    swipe.close();
    fn();
  }

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (e.key === "Escape") swipe.close();
    if (menu && isMenuKey(e)) {
      e.preventDefault();
      hold.fire();
    }
  }

  const s = swipe.handlers;
  const h = hold.handlers;
  const style = {
    "--offset": `${swipe.offset}px`,
    "--progress": swipe.progress,
  } as CSSProperties;

  return (
    <div
      className={clsx(
        styles.row,
        checked && styles.isDone,
        disabled && styles.isDisabled,
        current && styles.isCurrent,
        swipe.dragging && styles.isDragging,
        swipe.offset !== 0 && styles.isSwiped,
        swipe.offset > 0 && styles.isSwipedStart,
        (pressed || hold.holding) && styles.isPressed,
      )}
      style={style}
      {...OWN_SWIPE}
      onKeyDown={onKeyDown}
      onContextMenu={h.onContextMenu}
    >
      {swipeable && startActions.length > 0 && (
        <TodoRowActions
          actions={startActions}
          side="start"
          ref={startTray}
          onFocus={() => swipe.open("start")}
          onRun={run}
        />
      )}
      {swipeable && endActions.length > 0 && (
        <TodoRowActions
          actions={endActions}
          side="end"
          ref={endTray}
          onFocus={() => swipe.open("end")}
          onRun={run}
        />
      )}
      <div
        className={styles.content}
        onPointerDown={(e) => {
          s.onPointerDown(e);
          h.onPointerDown(e);
        }}
        onPointerMove={(e) => {
          s.onPointerMove(e);
          h.onPointerMove(e);
        }}
        onPointerUp={() => {
          s.onPointerUp();
          h.onPointerUp();
        }}
        onPointerCancel={() => {
          s.onPointerCancel();
          h.onPointerCancel();
        }}
        onClickCapture={s.onClickCapture}
      >
        {start && <span className={styles.start}>{start}</span>}
        <div className={styles.body}>
          {onOpen && (
            <button
              type="button"
              className={styles.open}
              aria-label={title}
              aria-current={current ? "page" : undefined}
              onClick={onOpen}
              disabled={disabled}
            />
          )}
          <span className={styles.title}>
            {linksFrom ? (
              <InlineText tokens={inline(title, linksFrom)} />
            ) : (
              <LinkText text={title} />
            )}
          </span>
          {hasMeta(props) && <TodoRowMeta {...props} />}
        </div>
      </div>
    </div>
  );
}
