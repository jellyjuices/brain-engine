export type PluginState = "on" | "off" | "not set up" | "broken";

export interface PluginField {
  key: string;
  label: string;
  kind: "text" | "secret" | "copy";
  help: string;
  value?: string;
}

export interface PluginSample {
  name: string;
  title: string;
  does: string;
  on: boolean;
  setup: PluginField[];
  missing?: string;
}

export type PluginScenario =
  "on" | "off" | "not-set-up" | "broken" | "own" | "loading" | "empty" | "error" | "offline";

export const PLUGIN_SCENARIOS: { value: PluginScenario; label: string }[] = [
  { value: "on", label: "On" },
  { value: "off", label: "Off" },
  { value: "not-set-up", label: "Not set up" },
  { value: "broken", label: "Broken" },
  { value: "own", label: "Your own plugin" },
  { value: "loading", label: "Loading" },
  { value: "empty", label: "Empty" },
  { value: "error", label: "Error" },
  { value: "offline", label: "Offline" },
];

export const PLUGIN_WORDS = {
  p1: "P1 · Option A · Switch in the row",
  p1Pick:
    "My pick. Settings lists each plugin with its switch, as the plan asks, and one tap turns it off. Try: turn a plugin off, then on.",
  p2: "P2 · Option B · Switch in the setup sheet",
  p2Pick:
    "Not my pick. One row per plugin keeps Settings short, but the switch is one more tap away. Try: tap a plugin, then use its switch.",
  title: "Plugins",
  what: "your plugins",
  setUp: (title: string) => `Set up ${title}`,
  states: { on: "On", off: "Off", "not set up": "Not set up", broken: "Broken" },
  isOff: (title: string) => `${title} is off`,
  copy: "Copy",
  copied: "Copied",
  copiedToast: (label: string) => `Copied ${label}`,
  saveFirst: (label: string) => `Save ${label} first.`,
  noValue: "Not made yet.",
  secret: "Kept on your home server. It never shows here.",
  emptyTitle: "No plugins yet",
  emptyBody: "Add one to the plugins folder on your home server. It shows here.",
  offlineTitle: "Can't reach your home server",
  offlineBody: "Your plugins keep the setting they had. Change them when you reconnect.",
};

const FEED = "https://brain.example.com/cal/sample.ics";

function calendar(on: boolean, value?: string): PluginSample {
  return {
    name: "calendar",
    title: "Calendar feed",
    does: "Send dated items as an iCalendar feed.",
    on,
    missing: value ? undefined : "Run the brain setup on your home server to make the link.",
    setup: [
      {
        key: "feed_url",
        label: "Feed URL",
        kind: "copy",
        help: "Paste this link into your calendar app.",
        value,
      },
    ],
  };
}

function hex(on: boolean, address: string): PluginSample {
  return {
    name: "hex",
    title: "Hex voice input",
    does: "Send voice notes from Hex to the brain.",
    on,
    setup: [
      {
        key: "script_line",
        label: "Script line",
        kind: "copy",
        help: "Paste this into Hex as the output step.",
        value: "BRAIN_URL=<address> bash hex-to-brain.sh",
      },
      {
        key: "brain_url",
        label: "Brain address",
        kind: "text",
        help: "The address of your home server.",
        value: address,
      },
    ],
  };
}

const OWN: PluginSample = {
  name: "weather",
  title: "Morning weather",
  does: "Add the weather to your journal each morning.",
  on: true,
  setup: [
    {
      key: "city",
      label: "City",
      kind: "text",
      help: "The place to look up.",
      value: "Halifax",
    },
    {
      key: "key",
      label: "Weather key",
      kind: "secret",
      help: "The key from your weather service.",
    },
  ],
};

const ADDRESS = "http://127.0.0.1:8787";
const READY = [calendar(true, FEED), hex(true, ADDRESS)];

export const PLUGIN_SAMPLES: Record<PluginScenario, PluginSample[]> = {
  on: READY,
  off: [calendar(false, FEED), hex(false, ADDRESS)],
  "not-set-up": [calendar(true), hex(true, "")],
  broken: [calendar(true, FEED), hex(true, "home-server:8787")],
  own: [...READY, OWN],
  loading: [],
  empty: [],
  error: READY,
  offline: [],
};

export interface PluginStatus {
  state: PluginState;
  fix?: string;
}

export function pluginStatus(plugin: PluginSample): PluginStatus {
  if (!plugin.on) return { state: "off" };
  if (plugin.missing) return { state: "not set up", fix: plugin.missing };
  const texts = plugin.setup.filter((f) => f.kind === "text");
  const blank = texts.find((f) => !f.value?.trim());
  if (blank) return { state: "not set up", fix: `Fill in ${blank.label}.` };
  const bad = texts.find((f) => f.key.endsWith("_url") && !/^https?:\/\//.test(f.value ?? ""));
  if (bad) return { state: "broken", fix: `${bad.label} must start with http:// or https://.` };
  return { state: "on" };
}

export function statusLine({ state, fix }: PluginStatus): string {
  const word = PLUGIN_WORDS.states[state];
  return fix ? `${word}. ${fix}` : word;
}
