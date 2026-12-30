import {
  CalendarBlankIcon,
  FigmaLogoIcon,
  GlobeIcon,
  SlackLogoIcon,
  VideoCameraIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import { NOT_READ } from "@shared/outside.ts";
import type { PullJob } from "@/lib/sync/pull-jobs.ts";

const ICONS: Record<string, PhosphorIcon> = {
  figma: FigmaLogoIcon,
  slack: SlackLogoIcon,
  meet: VideoCameraIcon,
  calendar: CalendarBlankIcon,
};

export function toolIcon(tool: string): PhosphorIcon {
  return ICONS[tool] ?? GlobeIcon;
}

export type LinkState = { kind: "read"; date: string } | { kind: "noKey" } | { kind: "unread" };

export function linkState(job: PullJob | undefined): LinkState {
  if (job?.reason === NOT_READ) return { kind: "noKey" };
  if (job?.state === "done" && job.finished)
    return { kind: "read", date: job.finished.slice(0, 10) };
  return { kind: "unread" };
}
