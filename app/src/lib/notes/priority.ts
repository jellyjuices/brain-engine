import { TagChevronIcon } from "@/components/icons/phosphor/index.ts";
import type { Priority } from "@shared/line/index.ts";

export type PriorityPick = Priority | "normal";

export const PRIORITY_ORDER: PriorityPick[] = ["high", "normal", "low"];

export const PRIORITY_ICON = TagChevronIcon;

export function hasPriorityMark(priority: PriorityPick | undefined): priority is Priority {
  return priority === "high" || priority === "low";
}
