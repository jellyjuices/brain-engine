import { FlagIcon } from "@phosphor-icons/react";

export type Priority = "high" | "normal" | "low";

export const ORDER: Priority[] = ["high", "normal", "low"];

export const PRIORITY_ICON = FlagIcon;

export const WORDS = {
  priority: "Priority",
  high: "High",
  normal: "Normal",
  low: "Low",
  remove: "Remove priority",
};
