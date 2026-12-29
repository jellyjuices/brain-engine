import type { PageHeaderProps } from "./page-header.tsx";
import { PageKicker } from "./page-kicker.tsx";
import { PageTitle } from "./page-title.tsx";
import styles from "./page-header.module.css";

type PageHeadingProps = Pick<
  PageHeaderProps,
  | "title"
  | "kicker"
  | "saveState"
  | "sub"
  | "onRename"
  | "onTitleInput"
  | "titleLabel"
  | "titleHint"
>;

export function PageHeading({
  title,
  kicker,
  saveState,
  sub,
  onRename,
  onTitleInput,
  titleLabel,
  titleHint,
}: PageHeadingProps) {
  return (
    <div className={styles.main}>
      <PageKicker kicker={kicker} saveState={saveState} />
      {(title || titleHint) && (
        <PageTitle
          title={title ?? ""}
          label={titleLabel}
          hint={titleHint}
          onRename={onRename}
          onTitleInput={onTitleInput}
        />
      )}
      {sub && <p className={styles.sub}>{sub}</p>}
    </div>
  );
}
