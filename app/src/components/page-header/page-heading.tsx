import type { PageHeaderProps } from "./page-header.tsx";
import { PageKicker } from "./page-kicker.tsx";
import { PageTitle } from "./page-title.tsx";
import styles from "./page-header.module.css";

type PageHeadingProps = Pick<
  PageHeaderProps,
  "title" | "kicker" | "saveState" | "sub" | "onRename" | "titleLabel"
>;

export function PageHeading({
  title,
  kicker,
  saveState,
  sub,
  onRename,
  titleLabel,
}: PageHeadingProps) {
  return (
    <div className={styles.main}>
      <PageKicker kicker={kicker} saveState={saveState} />
      {title && <PageTitle title={title} label={titleLabel} onRename={onRename} />}
      {sub && <p className={styles.sub}>{sub}</p>}
    </div>
  );
}
