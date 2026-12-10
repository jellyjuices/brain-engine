import clsx from "clsx";
import type { ReactNode } from "react";
import type { Icon } from "@phosphor-icons/react";
import { ArrowBendDownRightIcon, TargetIcon, UsersIcon } from "@phosphor-icons/react";
import { AreaIndicator } from "../area-indicator/area-indicator.tsx";
import { Chip } from "../chip/chip.tsx";
import { WhenChip } from "../when-chip/when-chip.tsx";
import { PriorityChip } from "../chip/priority-chip.tsx";
import { hasPriorityMark } from "@/lib/notes/priority.ts";
import type { TodoRowProps } from "./todo-row.tsx";
import visually from "../visually-hidden/visually-hidden.module.css";
import styles from "./todo-row-meta.module.css";

type MetaProps = Pick<
  TodoRowProps,
  | "tag"
  | "areas"
  | "when"
  | "people"
  | "priority"
  | "goal"
  | "goalAreas"
  | "check"
  | "checkLabel"
  | "from"
  | "markLabels"
  | "disabled"
>;

export function hasMeta(p: MetaProps) {
  return Boolean(
    hasPriorityMark(p.priority) ||
    p.tag ||
    p.when ||
    p.people?.length ||
    p.goal ||
    p.check ||
    p.from,
  );
}

interface ExtraProps {
  glyph: Icon;
  mark?: ReactNode;
  hidden?: string;
  children: string;
}

function Extra({ glyph: Glyph, mark, hidden, children }: ExtraProps) {
  return (
    <span className={styles.extra}>
      {mark ?? <Glyph aria-hidden className={styles.extraGlyph} />}
      {hidden && <span className={visually.hidden}>{hidden} </span>}
      {children}
    </span>
  );
}

function goalMark(areas: string[] | undefined) {
  return areas?.length ? <AreaIndicator areas={areas} /> : undefined;
}

export function TodoRowMeta({
  tag,
  areas,
  when,
  people,
  priority,
  goal,
  goalAreas,
  check,
  checkLabel = "Not sure where",
  from,
  markLabels,
  disabled,
}: MetaProps) {
  return (
    <div className={clsx(styles.meta, disabled && styles.disabled)}>
      <PriorityChip priority={priority} disabled={disabled} />
      {tag && <Chip label={tag} areas={areas} disabled={disabled} />}
      {when && <WhenChip {...when} />}
      {people && people.length > 0 && (
        <Extra glyph={UsersIcon} hidden={markLabels?.people}>
          {people.join(", ")}
        </Extra>
      )}
      {goal && (
        <Extra glyph={TargetIcon} hidden={markLabels?.goal} mark={goalMark(goalAreas)}>
          {goal}
        </Extra>
      )}
      {check && <Chip label={checkLabel} variant="check" disabled={disabled} />}
      {from && (
        <Extra glyph={ArrowBendDownRightIcon} hidden={markLabels?.from}>
          {from}
        </Extra>
      )}
    </div>
  );
}
