import { LinkText } from "@/components/link-text/link-text.tsx";
import styles from "./timeline-entry.module.css";
import clsx from "clsx";
import { ArrowBendDownRightIcon, type Icon } from "@/components/icons/phosphor/index.ts";
import { AreaIndicator } from "../area-indicator/area-indicator.tsx";
import { Chip } from "../chip/chip.tsx";

export type TimelineEntryProps = {
  date: string;
  dateLabel: string;
  kind: string;
  text: string;
  about?: string;
  aboutIcon?: Icon;
  aboutTint?: string;
  areas?: string[];
  quote?: boolean;
  before?: string;
  from?: string;
  onOpen?: () => void;
};

export const TimelineEntry = (props: TimelineEntryProps) => {
  const { date, dateLabel, kind, areas, quote, before, from, onOpen } = props;
  const body = quote ? `“${props.text}”` : props.text;
  return (
    <div className={clsx(styles.timelineEntry, onOpen && styles.isLink)}>
      <p className={styles.meta}>
        <time dateTime={date}>{dateLabel}</time>
        <span aria-hidden> · </span>
        <span>{kind}</span>
        {props.about && (
          <>
            <span aria-hidden> · </span>
            {props.aboutIcon ? (
              <Chip label={props.about} icon={props.aboutIcon} tint={props.aboutTint} />
            ) : (
              <span className={styles.about}>
                {areas && <AreaIndicator areas={areas} />}
                {props.about}
              </span>
            )}
          </>
        )}
        {from && (
          <>
            <span aria-hidden> · </span>
            <span className={styles.about}>
              <ArrowBendDownRightIcon aria-hidden className={styles.glyph} />
              {from}
            </span>
          </>
        )}
      </p>
      {onOpen ? (
        <button type="button" className={clsx(styles.text, styles.open)} onClick={onOpen}>
          {body}
        </button>
      ) : (
        <p className={styles.text}>
          <LinkText text={body} inert={!!onOpen} />
        </p>
      )}
      {before && <p className={styles.beforeText}>{before}</p>}
    </div>
  );
};
