import clsx from "clsx";
import type { ReactNode } from "react";
import type { Icon } from "@/components/icons/phosphor/index.ts";
import {
  ArrowBendDownRightIcon,
  TargetIcon,
  UsersIcon,
} from "@/components/icons/phosphor/index.ts";
import { AreaIndicator } from "../area-indicator/area-indicator.tsx";
import { Chip } from "../chip/chip.tsx";
import { WhenChip } from "../when-chip/when-chip.tsx";
import { PriorityChip } from "../chip/priority-chip.tsx";
import { hasPriorityMark } from "@/lib/notes/priority.ts";
import type { TodoRowProps } from "./todo-row.tsx";
import { VisuallyHidden } from "goose-ds";
import styles from "./todo-row-meta.module.css";

type MetaProps = Pick<
  TodoRowProps,
  | "tag"
  | "tagIcon"
  | "tagTint"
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
      {hidden && <VisuallyHidden>{hidden} </VisuallyHidden>}
      {children}
    </span>
  );
}

function goalMark(areas: string[] | undefined) {
  return areas?.length ? <AreaIndicator areas={areas} /> : undefined;
}

function tagChip({ tag, tagIcon, tagTint, areas, disabled }: MetaProps) {
  if (!tag) return null;
  return <Chip label={tag} icon={tagIcon} tint={tagTint} areas={areas} disabled={disabled} />;
}

function peopleExtra(people: string[] | undefined, label: string | undefined) {
  if (!people?.length) return null;
  return (
    <Extra glyph={UsersIcon} hidden={label}>
      {people.join(", ")}
    </Extra>
  );
}

export function TodoRowMeta(props: MetaProps) {
  const { when, people, priority, goal, goalAreas, check, from, markLabels, disabled } = props;
  const checkLabel = props.checkLabel ?? "Not sure where";
  return (
    <div className={clsx(styles.meta, disabled && styles.disabled)}>
      <PriorityChip priority={priority} disabled={disabled} />
      {tagChip(props)}
      {when && <WhenChip {...when} />}
      {peopleExtra(people, markLabels?.people)}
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
