import clsx from "clsx";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import header from "@/components/page-header/page-header.module.css";
import { mixGlow } from "@/lib/design/area-mix.ts";
import { go, plainLink } from "@/lib/platform/router.ts";
import { useDesktopLayout } from "./desktop-layout.ts";
import styles from "./desktop-split.module.css";
import { useKeptFocus } from "./use-kept-focus.ts";

export interface DesktopSplitProps {
  title: string;
  list: ReactNode;
  item?: ReactNode;
  empty?: ReactNode;
  keepColumns?: boolean;
  itemKey: string;
  itemLabel: string;
  picked: boolean;
  areas?: string[];
}

function pageOf(path: string): string | undefined {
  return path.split(/[/?]/)[1];
}

function replaceInPlace(event: MouseEvent, list: HTMLElement | null) {
  if (!(event.target instanceof Node) || !list?.contains(event.target)) return;
  const href = plainLink(event.nativeEvent);
  if (!href || pageOf(href) !== pageOf(location.pathname)) return;
  event.preventDefault();
  go(href, true);
}

function Glow({ areas }: { areas?: string[] }) {
  const glow = areas?.length ? ({ "--page-glow": mixGlow(areas) } as CSSProperties) : undefined;
  return <div className={header.pageCorner} style={glow} aria-hidden />;
}

export function DesktopSplit(props: DesktopSplitProps) {
  const { title, list, item, empty, keepColumns, itemKey, itemLabel, picked, areas } = props;
  const { split } = useDesktopLayout();
  const { list: listPane, item: itemPane, onFocus } = useKeptFocus(itemKey, split);
  const hasItem = item !== undefined && !empty && (split || picked);
  const hasColumns = split && !empty && (hasItem || keepColumns);
  const isBehind = hasItem && !split;

  return (
    <div
      className={clsx(
        styles.frame,
        split && styles.split,
        hasColumns && styles.columns,
        picked && styles.isPicked,
      )}
      onFocus={onFocus}
      onClick={(event) => split && picked && replaceInPlace(event, listPane.current)}
    >
      {split && <Glow areas={areas} />}
      <section
        ref={listPane}
        className={clsx(styles.pane, styles.list)}
        aria-label={split ? title : undefined}
        aria-hidden={isBehind || undefined}
        inert={isBehind}
        tabIndex={-1}
      >
        {list}
        {empty && <div className={styles.center}>{empty}</div>}
      </section>
      {hasItem && (
        <section
          ref={itemPane}
          className={clsx(styles.pane, styles.item)}
          aria-label={itemLabel}
          tabIndex={-1}
        >
          {item}
        </section>
      )}
    </div>
  );
}
