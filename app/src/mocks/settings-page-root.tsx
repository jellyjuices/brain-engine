import {
  ArrowCircleUpIcon,
  ArrowsClockwiseIcon,
  CloudSlashIcon,
  DevicesIcon,
  HardDrivesIcon,
  LinkIcon,
  PaletteIcon,
  PuzzlePieceIcon,
  ShieldCheckIcon,
  SlidersHorizontalIcon,
  SparkleIcon,
  WarningIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { copy } from "@/content/index.ts";
import { lockAfter } from "@/lib/lock/lock-after.ts";
import { homeView } from "@/lib/sync/update-view.ts";
import { ONLINE_WORDS } from "./go-online-data.ts";
import {
  AGENT_WORDS,
  DEVICE_WORDS,
  lockText,
  PLUGIN_ROOT,
  SERVER_WORDS,
  SETTINGS_WORDS,
  storageTotal,
} from "./settings-page-data.ts";
import { BrainIdentity } from "./settings-page-identity.tsx";
import { LOOK_WORDS, lookName } from "./settings-page-look-data.ts";
import { OpenRow, type NestedPage } from "./settings-page-nest.tsx";
import { PRIVACY_WORDS } from "./settings-page-privacy-words.ts";
import type { SettingsSample } from "./settings-page-state.ts";

interface Need {
  page: string;
  icon: PhosphorIcon;
  title: string;
  sub: string;
  variant?: "warning" | "danger";
}

function updateNeed({ update }: SettingsSample): Need | undefined {
  if (update.loaded.kind !== "ready") return undefined;
  const view = homeView(update.loaded.data);
  const row = { page: "homeServer", icon: ArrowCircleUpIcon };
  const failed = { ...row, icon: WarningIcon, variant: "danger" as const };
  switch (view.kind) {
    case "ready":
      return {
        ...row,
        title: copy.settings.updateReady,
        sub: copy.settings.updateReadyHint(view.to),
      };
    case "running":
      return { ...row, title: copy.settings.updating(view.to), sub: copy.settings.updatingHint };
    case "failed":
      return { ...failed, title: copy.settings.updateFailed, sub: view.hint };
    case "appFailed":
      return { ...failed, title: copy.settings.appFailed, sub: view.hint };
    default:
      return undefined;
  }
}

function needsOf(sample: SettingsSample, fault?: string): Need[] {
  const { away, host, agent, lines } = sample;
  const needs: (Need | false | undefined)[] = [
    away && {
      page: "homeServer",
      icon: CloudSlashIcon,
      title: SERVER_WORDS.awayTitle,
      sub: SERVER_WORDS.awaySafe,
      variant: "danger",
    },
    updateNeed(sample),
    lines.length > 0 && {
      page: "unsent",
      icon: ArrowsClockwiseIcon,
      title: DEVICE_WORDS.unsent(lines.length),
      sub: away ? DEVICE_WORDS.unsentAway : DEVICE_WORDS.unsentSub,
      variant: "warning",
    },
    fault !== undefined && {
      page: "plugins",
      icon: WarningIcon,
      title: PLUGIN_ROOT.fault(fault),
      sub: PLUGIN_ROOT.faultSub,
      variant: "danger",
    },
    !agent && {
      page: "agent",
      icon: SparkleIcon,
      title: AGENT_WORDS.linkFirst,
      sub: AGENT_WORDS.linkFirstHint,
    },
    !host && {
      page: "linkDevice",
      icon: LinkIcon,
      title: ONLINE_WORDS.title,
      sub: SERVER_WORDS.linkHint,
    },
  ];
  return needs.filter((need): need is Need => !!need);
}

function serverLine({ away, fresh }: SettingsSample): string {
  if (away) return SERVER_WORDS.lastReached;
  return `${copy.settings.version(__APP_VERSION__)} · ${storageTotal(fresh)}`;
}

export interface SettingsRootProps {
  sample: SettingsSample;
  devices?: NestedPage;
  plugins?: NestedPage;
  privacy?: NestedPage;
}

export function SettingsRoot({ sample, devices, plugins, privacy }: SettingsRootProps) {
  const { away, look } = sample;
  const needs = needsOf(sample, plugins?.fault);
  return (
    <>
      <BrainIdentity
        sample={sample}
        line={away ? SERVER_WORDS.away : SERVER_WORDS.online}
        off={away}
      />
      {needs.length > 0 && (
        <List label={SETTINGS_WORDS.needsYou}>
          {needs.map((need) => (
            <OpenRow key={need.title} variant="primary" {...need} />
          ))}
        </List>
      )}
      <List>
        <OpenRow
          page="homeServer"
          icon={HardDrivesIcon}
          title={copy.settings.homeServer}
          sub={serverLine(sample)}
        />
        <OpenRow
          page="devices"
          icon={DevicesIcon}
          title={DEVICE_WORDS.devices}
          sub={devices?.summary}
        />
        <OpenRow
          page="appSettings"
          icon={SlidersHorizontalIcon}
          title={DEVICE_WORDS.appSettings}
          sub={lockText(lockAfter())}
        />
      </List>
      <List>
        <OpenRow
          page="plugins"
          icon={PuzzlePieceIcon}
          title={PLUGIN_ROOT.title}
          sub={plugins?.summary}
        />
        <OpenRow
          page="privacy"
          icon={ShieldCheckIcon}
          title={PRIVACY_WORDS.title}
          sub={privacy?.summary}
        />
        <OpenRow page="look" icon={PaletteIcon} title={LOOK_WORDS.title} sub={lookName(look)} />
      </List>
    </>
  );
}
