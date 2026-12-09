import {
  CaretDoubleDownIcon,
  CaretDoubleUpIcon,
  MinusIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";

export type Priority = "high" | "normal" | "low";

export const ORDER: Priority[] = ["high", "normal", "low"];

export const WORDS = {
  priority: "Priority",
  high: "High",
  normal: "Normal",
  low: "Low",
  mark: { high: "High priority", normal: "", low: "Low priority" },
  remove: "Remove priority",
};

export const LOOK: Record<Priority, { icon: PhosphorIcon; color: string }> = {
  high: { icon: CaretDoubleUpIcon, color: "var(--status-late)" },
  normal: { icon: MinusIcon, color: "var(--text-secondary)" },
  low: { icon: CaretDoubleDownIcon, color: "var(--text-secondary)" },
};
