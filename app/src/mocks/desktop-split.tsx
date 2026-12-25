import clsx from "clsx";
import {
  useEffect,
  useRef,
  type CSSProperties,
  type FocusEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { mixGlow } from "@/lib/design/area-mix.ts";
import { go } from "@/lib/platform/router.ts";
import { useDesktopLayout } from "./desktop-layout.ts";
import styles from "./desktop.module.css";

export interface DesktopSplitProps {
  title: string;
  list: ReactNode;
  item?: ReactNode;
  itemKey: string;
  itemLabel: string;
  picked: boolean;
  areas?: string[];
}

function lostFocus(): boolean {
  const { activeElement } = document;
  return !activeElement || activeElement === document.body || !!activeElement.closest("[hidden]");
}

function openInPlace(event: MouseEvent) {
  const isPlain = event.button === 0 && !(event.metaKey || event.ctrlKey || event.shiftKey);
  const href =
    event.target instanceof Element && event.target.closest("a[href^='/']")?.getAttribute("href");
  if (!isPlain || !href || event.defaultPrevented) return;
  event.preventDefault();
  go(href, true);
}

function useKeptFocus(itemKey: string, picked: boolean, split: boolean) {
  const list = useRef<HTMLElement>(null);
  const item = useRef<HTMLElement>(null);
  const last = useRef<HTMLElement | null>(null);

  function keepFocus() {
    if (!lostFocus()) return;
    const shown = picked ? item.current : last.current && list.current;
    ((split && last.current) || shown)?.focus({ preventScroll: true });
  }

  useEffect(() => {
    item.current?.scrollTo?.({ top: 0 });
  }, [itemKey]);

  useEffect(keepFocus);

  function onFocus({ target }: FocusEvent) {
    last.current = item.current?.contains(target) ? item.current : list.current;
  }

  return { list, item, onFocus, keepFocus };
}

export function DesktopSplit(props: DesktopSplitProps) {
  const { title, list, item, itemKey, itemLabel, picked, areas } = props;
  const { split } = useDesktopLayout();
  const {
    list: listPane,
    item: itemPane,
    onFocus,
    keepFocus,
  } = useKeptFocus(itemKey, picked, split);
  const glow = areas?.length ? ({ "--page-glow": mixGlow(areas) } as CSSProperties) : undefined;
  const hasItem = item !== undefined;

  function onClick(event: MouseEvent) {
    const inList = event.target instanceof Node && listPane.current?.contains(event.target);
    if (split && picked && inList) openInPlace(event);
    requestAnimationFrame(keepFocus);
  }

  return (
    <main className={styles.page} aria-label={title}>
      <div
        className={clsx(styles.frame, split && hasItem && styles.split)}
        onFocus={onFocus}
        onClick={onClick}
      >
        <div className={styles.corner} style={glow} aria-hidden />
        <section
          ref={listPane}
          className={styles.pane}
          aria-label={title}
          tabIndex={-1}
          hidden={!split && picked && hasItem}
        >
          {list}
        </section>
        {hasItem && (
          <section
            ref={itemPane}
            className={clsx(styles.pane, styles.item)}
            aria-label={itemLabel}
            tabIndex={-1}
            hidden={!split && !picked}
          >
            {item}
          </section>
        )}
      </div>
    </main>
  );
}
