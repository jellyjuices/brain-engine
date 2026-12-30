import { LockKeyIcon } from "@/components/icons/phosphor/index.ts";
import clsx from "clsx";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon/icon.tsx";
import { LinkText } from "@/components/link-text/link-text.tsx";
import { copy } from "@/content/index.ts";
import styles from "./list-row.module.css";
import { ListRowEnd, type ListRowEndProps } from "./list-row-end.tsx";
import { ListRowStart, type ListRowStartProps } from "./list-row-start.tsx";

export interface ListRowBodyProps extends ListRowStartProps, ListRowEndProps {
  title: ReactNode;
  sub?: ReactNode;
  clamp?: boolean;
  locked?: boolean;
}

function titleText(title: ReactNode, inert: boolean): ReactNode {
  return typeof title === "string" ? <LinkText text={title} inert={inert} /> : title;
}

export function ListRowBody({ inert, ...row }: ListRowBodyProps & { inert: boolean }) {
  const { title, clamp, locked, icon, shape, state, areas, checked, mark, busy, chevron } = row;
  const sub = locked ? copy.privacy.locked.mark : row.sub;
  const end = locked ? <Icon icon={LockKeyIcon} /> : row.end;
  return (
    <>
      <ListRowStart icon={icon} shape={shape} state={state} areas={areas} checked={checked} />
      <span className={styles.main}>
        <span className={clsx(styles.title, clamp && styles.clamp)}>{titleText(title, inert)}</span>
        {sub && <span className={styles.sub}>{sub}</span>}
      </span>
      <ListRowEnd end={end} mark={mark} busy={busy} chevron={chevron} />
    </>
  );
}
