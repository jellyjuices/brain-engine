export interface PluginField {
  key: string;
  label: string;
  kind: "text" | "secret" | "copy";
  help: string;
  private?: boolean;
  value?: string;
}

export interface MockPlugin {
  name: string;
  title: string;
  does: string;
  setup: PluginField[];
  on: boolean;
  copied?: boolean;
}

export interface PluginStatus {
  state: "on" | "off" | "not set up" | "broken";
  fix?: string;
}

export const PLUGIN_WORDS = {
  a1: "A1 · Plugins in Settings",
  title: "Plugins",
  views: [
    { value: "used", label: "In use" },
    { value: "fresh", label: "New brain" },
    { value: "fix", label: "Needs a fix" },
    { value: "loading", label: "Loading" },
    { value: "offline", label: "Offline" },
  ],
  what: "your plugins",
  offline: "Connect to see your plugins and change them.",
  states: { on: "On", off: "Off", "not set up": "Not set up", broken: "Needs a fix" },
  use: (title: string) => `Use ${title}`,
  copy: "Copy",
  copyField: (label: string) => `Copy ${label}`,
  copied: (label: string) => `Copied ${label}`,
  hidden: "Hidden. Tap Copy to use it.",
  fillFirst: (label: string) => `Fill in ${label} first.`,
  keyKept: "Saved. Type a new one to change it.",
  save: (title: string) => `Save ${title}`,
  saved: (title: string) => `Saved in ${title}`,
};

const CALENDAR: MockPlugin = {
  name: "calendar",
  title: "Calendar feed",
  does: "Shows your dated to-dos and events in your calendar app.",
  on: false,
  setup: [
    {
      key: "feed_url",
      label: "Feed link",
      kind: "copy",
      private: true,
      help: "Add this link to your calendar app as a new calendar. Anyone with the link can see your dates.",
      value: "https://brain.example.com/cal/made-up-link.ics",
    },
  ],
};

const HEX: MockPlugin = {
  name: "hex",
  title: "Hex voice input",
  does: 'Adds what you say after the word "brain" to your journal.',
  on: false,
  setup: [
    {
      key: "brain_url",
      label: "Address to send to",
      kind: "text",
      help: "The address of your home server, as the device with Hex sees it.",
      value: "http://127.0.0.1:8787",
    },
    {
      key: "script_line",
      label: "Line for Hex",
      kind: "copy",
      help: "Paste this into Hex, in the command that runs after you speak.",
      value: "BRAIN_URL={brain_url} bash ~/brain-engine/ops/scripts/hex-to-brain.sh",
    },
  ],
};

const CUSTOM: MockPlugin = {
  name: "saved-articles",
  title: "Saved articles",
  does: "Adds each article you save in your reading app to your brain as a resource.",
  on: false,
  setup: [
    {
      key: "list_url",
      label: "Reading list address",
      kind: "text",
      help: "Copy it from the Share menu of your reading app.",
    },
    {
      key: "app_key",
      label: "Reading app key",
      kind: "secret",
      help: "Your reading app makes this key. It stays on your home server.",
    },
  ],
};

export const PLUGIN_SETS: Record<string, MockPlugin[]> = {
  used: [{ ...CALENDAR, on: true, copied: true }, { ...HEX, on: true, copied: true }, CUSTOM],
  fresh: [CALENDAR, HEX],
  fix: [{ ...CALENDAR, on: true, copied: true }, withBadAddress(HEX), { ...CUSTOM, on: true }],
};

function withBadAddress(plugin: MockPlugin): MockPlugin {
  return { ...withValues(plugin, { brain_url: "home-server:8787" }), on: true, copied: true };
}

export function typedValues(plugin: MockPlugin): Record<string, string> {
  const typed = plugin.setup.filter((field) => field.kind !== "copy");
  return Object.fromEntries(typed.map((field) => [field.key, field.value ?? ""]));
}

export function withValues(plugin: MockPlugin, values: Record<string, string>): MockPlugin {
  const setup = plugin.setup.map((field) => {
    const typed = values[field.key]?.trim();
    const value = field.kind === "secret" ? typed || field.value : (typed ?? field.value);
    return { ...field, value };
  });
  return { ...plugin, setup };
}

export function emptyField({ setup }: MockPlugin): PluginField | undefined {
  return setup.find((field) => field.kind !== "copy" && !field.value);
}

export function copyText(plugin: MockPlugin, { value = "" }: PluginField): string {
  return Object.entries(typedValues(plugin)).reduce(
    (text, [key, typed]) => text.replace(`{${key}}`, typed),
    value,
  );
}

export function pluginStatus(plugin: MockPlugin): PluginStatus {
  if (!plugin.on) return { state: "off" };
  const empty = emptyField(plugin);
  if (empty) return { state: "not set up", fix: `Fill in ${empty.label}.` };
  const bad = plugin.setup.find(
    ({ key, value = "" }) => key.endsWith("_url") && !/^https?:\/\//.test(value),
  );
  if (bad) return { state: "broken", fix: `${bad.label} must start with http:// or https://.` };
  return { state: "on" };
}
