import {
  ArrowCircleUpIcon,
  ArrowsClockwiseIcon,
  CloudSlashIcon,
  SparkleIcon,
  WarningIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import type { PluginFault } from "@/lib/sync/home-server-api.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import type { UpdateRead } from "@/lib/sync/update-api.ts";
import { homeView } from "@/lib/sync/update-view.ts";
import type { PageId } from "./page-ids.ts";

export interface Need {
  page?: PageId;
  href?: string;
  chevron?: boolean;
  icon: PhosphorIcon;
  title: string;
  sub?: string;
  variant: "primary" | "warning" | "danger";
}

export interface NeedsInput {
  away: boolean;
  loaded: Loaded<UpdateRead>;
  waiting: number;
  faults: PluginFault[];
  noAgent?: boolean;
}

const AWAY: Need = {
  page: "server",
  icon: CloudSlashIcon,
  title: copy.settings.awayTitle,
  sub: copy.settings.awaySafe,
  variant: "danger",
};

function updateNeeds(loaded: Loaded<UpdateRead>): Need[] {
  if (loaded.kind !== "ready") return [];
  const view = homeView(loaded.data);
  const news = { page: "server", icon: ArrowCircleUpIcon, variant: "primary" } as const;
  const failure = { page: "server", icon: WarningIcon, variant: "danger" } as const;
  switch (view.kind) {
    case "ready":
      return [
        { ...news, title: copy.settings.updateReady, sub: copy.settings.updateReadyHint(view.to) },
      ];
    case "running":
      return [{ ...news, title: copy.settings.updating(view.to), sub: copy.settings.updatingHint }];
    case "failed":
      return [{ ...failure, title: copy.settings.updateFailed, sub: view.hint }];
    case "appFailed":
      return [{ ...failure, title: copy.settings.appFailed, sub: view.hint }];
    default:
      return [];
  }
}

function unsentNeed(waiting: number, away: boolean): Need {
  return {
    page: "app/unsent",
    icon: ArrowsClockwiseIcon,
    title: copy.settings.unsent(waiting),
    sub: away ? copy.settings.unsentWaits : copy.settings.unsentHere,
    variant: "warning",
  };
}

function faultNeed({ title, fix }: PluginFault): Need {
  return {
    icon: WarningIcon,
    title: copy.settings.pluginFault(title),
    sub: fix,
    variant: "danger",
  };
}

const LINK_AGENT: Need = {
  href: "/setup/agent",
  chevron: true,
  icon: SparkleIcon,
  title: copy.setup.agent.intro,
  sub: copy.setup.agent.needHint,
  variant: "primary",
};

export function needsOf({ away, loaded, waiting, faults, noAgent }: NeedsInput): Need[] {
  return [
    ...(away ? [AWAY] : []),
    ...updateNeeds(loaded),
    ...(waiting > 0 ? [unsentNeed(waiting, away)] : []),
    ...faults.map(faultNeed),
    ...(noAgent ? [LINK_AGENT] : []),
  ];
}
