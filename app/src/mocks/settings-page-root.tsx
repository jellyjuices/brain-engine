import {
  ArrowCircleUpIcon,
  ArrowsClockwiseIcon,
  CloudSlashIcon,
  DeviceMobileIcon,
  DevicesIcon,
  HardDrivesIcon,
  LinkIcon,
  PaletteIcon,
  PlugsConnectedIcon,
  SparkleIcon,
  TreeStructureIcon,
  WarningIcon,
  type Icon as PhosphorIcon,
} from "@phosphor-icons/react";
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
  SORT_WORDS,
  storageTotal,
} from "./settings-page-data.ts";
import { BrainIdentity } from "./settings-page-identity.tsx";
import { LOOK_WORDS, lookName } from "./settings-page-look-data.ts";
import { OpenRow } from "./settings-page-nest.tsx";
import type { SettingsSample } from "./settings-page-state.ts";

interface Need {
  page: string;
  icon: PhosphorIcon;
  title: string;
  sub: string;
}

function updateNeed({ update }: SettingsSample): Need | undefined {
  if (update.loaded.kind !== "ready") return undefined;
  const view = homeView(update.loaded.data);
  const row = { page: "homeServer", icon: ArrowCircleUpIcon };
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
      return { ...row, icon: WarningIcon, title: copy.settings.updateFailed, sub: view.hint };
    case "appFailed":
      return { ...row, icon: WarningIcon, title: copy.settings.appFailed, sub: view.hint };
    default:
      return undefined;
  }
}

function needsOf(sample: SettingsSample): Need[] {
  const { away, host, agent, lines, view } = sample;
  const needs: (Need | false | undefined)[] = [
    away && {
      page: "homeServer",
      icon: CloudSlashIcon,
      title: SERVER_WORDS.awayTitle,
      sub: SERVER_WORDS.awaySafe,
    },
    updateNeed(sample),
    lines.length > 0 && {
      page: "unsent",
      icon: ArrowsClockwiseIcon,
      title: DEVICE_WORDS.unsent(lines.length),
      sub: away ? DEVICE_WORDS.unsentAway : DEVICE_WORDS.unsentSub,
    },
    view === "plugin" && {
      page: "plugins",
      icon: WarningIcon,
      title: PLUGIN_ROOT.fault,
      sub: PLUGIN_ROOT.faultSub,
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

function deviceCount({ fresh, host }: SettingsSample): string {
  if (!host) return DEVICE_WORDS.none;
  return fresh ? DEVICE_WORDS.one : DEVICE_WORDS.count;
}

export function SettingsRoot({ sample }: { sample: SettingsSample }) {
  const { away, fresh, steps, look } = sample;
  const needs = needsOf(sample);
  const stepsOn = steps.filter(({ state }) => state === "on").length;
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
          sub={deviceCount(sample)}
        />
        <OpenRow
          page="thisDevice"
          icon={DeviceMobileIcon}
          title={copy.settings.thisDevice}
          sub={lockText(lockAfter())}
        />
      </List>
      <List>
        <OpenRow
          page="plugins"
          icon={PlugsConnectedIcon}
          title={PLUGIN_ROOT.title}
          sub={fresh ? PLUGIN_ROOT.none : PLUGIN_ROOT.used}
        />
        <OpenRow
          page="sorting"
          icon={TreeStructureIcon}
          title={SORT_WORDS.title}
          sub={SORT_WORDS.on(stepsOn, steps.length)}
        />
        <OpenRow page="look" icon={PaletteIcon} title={LOOK_WORDS.title} sub={lookName(look)} />
      </List>
    </>
  );
}
