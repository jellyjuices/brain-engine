import {
  BookOpenIcon,
  BriefcaseIcon,
  CalendarBlankIcon,
  ChatCircleDotsIcon,
  CheckSquareIcon,
  DesktopIcon,
  DeviceMobileIcon,
  DevicesIcon,
  DeviceTabletIcon,
  DotsThreeIcon,
  FileTextIcon,
  HeartIcon,
  HouseIcon,
  LaptopIcon,
  LightbulbIcon,
  NoteIcon,
  PackageIcon,
  ScalesIcon,
  SquaresFourIcon,
  TargetIcon,
  TrayIcon,
  UserIcon,
  UsersIcon,
  type Icon as PhosphorIcon,
} from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";

const KIND_ICON = {
  todo: CheckSquareIcon,
  journal: BookOpenIcon,
  person: UserIcon,
  place: HouseIcon,
  thing: PackageIcon,
  resource: FileTextIcon,
  intake: ChatCircleDotsIcon,
  other: DotsThreeIcon,
  area: SquaresFourIcon,
  project: BriefcaseIcon,
  group: UsersIcon,
  topic: LightbulbIcon,
  event: CalendarBlankIcon,
  note: NoteIcon,
  goal: TargetIcon,
  decision: ScalesIcon,
  capture: TrayIcon,
  lens: HeartIcon,
  device: DevicesIcon,
} as const satisfies Record<string, PhosphorIcon>;

export type KindName = keyof typeof KIND_ICON;

const DEVICE_ICON = {
  phone: DeviceMobileIcon,
  tablet: DeviceTabletIcon,
  laptop: LaptopIcon,
  desktop: DesktopIcon,
} as const satisfies Record<string, PhosphorIcon>;

export type DeviceType = keyof typeof DEVICE_ICON;

const TYPE_KIND: Record<string, KindName> = {
  Area: "area",
  Project: "project",
  Person: "person",
  Group: "group",
  Place: "place",
  Thing: "thing",
  Topic: "topic",
  Event: "event",
  Note: "note",
  Journal: "journal",
  Goal: "goal",
  Decision: "decision",
  Capture: "capture",
  Lens: "lens",
};

const FOLDER_KIND: Record<string, KindName> = {
  areas: "area",
  projects: "project",
  people: "person",
  groups: "group",
  places: "place",
  things: "thing",
  topics: "topic",
  events: "event",
  journal: "journal",
  resources: "note",
  me: "lens",
  decisions: "decision",
};

export interface KindLook {
  shape: KindName;
  icon: PhosphorIcon;
}

export function kindLook(kind: KindName): KindLook {
  return { shape: kind, icon: KIND_ICON[kind] };
}

export function deviceLook(type: DeviceType): KindLook {
  return { shape: "device", icon: DEVICE_ICON[type] };
}

export function folderLook(folder: string): KindLook {
  return kindLook(FOLDER_KIND[folder] ?? "note");
}

export function typeLook(type: string | undefined): KindLook {
  return kindLook(TYPE_KIND[type ?? ""] ?? "note");
}

export function typeWord(type: string | undefined): string | undefined {
  if (type === "Capture") return copy.inbox.tag;
  return type === "Lens" ? copy.notes.folders.me : type;
}
