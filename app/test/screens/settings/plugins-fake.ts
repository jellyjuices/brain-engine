import { vi } from "vitest";
import type { Plugin, PluginChange, PluginField } from "@/lib/sync/plugins-api.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { status } from "./update-fake.ts";

export const FEED = "https://brain.example.com/cal/made-up-link.ics";
export const ADDRESS = "http://127.0.0.1:8787";

export const CALENDAR: Plugin = {
  name: "calendar",
  title: "Calendar feed",
  does: "Shows your dated to-dos in your calendar app.",
  icon: '<svg xmlns="http://www.w3.org/2000/svg"/>',
  needs: "A linked device",
  now: "Your calendar app shows your dated to-dos after it reads the link.",
  stops: "Your calendar app gets no new dates.",
  state: "off",
  on: false,
  setup: [
    {
      key: "feed_url",
      label: "Feed link",
      kind: "copy",
      to: "your calendar app",
      caution: "Anyone with this link can read your to-dos.",
      help: "Add a calendar from a link.",
      value: FEED,
    },
  ],
};

export const HEX: Plugin = {
  name: "hex",
  title: "Hex voice input",
  does: "Adds what you say to your journal.",
  safe: "What you said waits on the computer with Hex.",
  now: "What you say goes to your journal.",
  state: "off",
  on: false,
  setup: [
    { key: "brain_url", label: "Home server address", kind: "text", help: "The address of Brain." },
    {
      key: "script_line",
      label: "Line for Hex",
      kind: "copy",
      to: "Hex",
      help: "Paste the line in the command that runs after you speak.",
      unavailable: true,
    },
  ],
};

export const ARTICLES: Plugin = {
  name: "saved-articles",
  title: "Saved articles",
  does: "Adds each article you save as a resource.",
  state: "off",
  on: false,
  setup: [
    { key: "app_key", label: "Reading app key", kind: "secret", help: "Make this key first." },
    { key: "size", label: "Article size", kind: "choice", help: "Pick a size." },
  ],
};

export const SLACK: Plugin = {
  name: "slack",
  title: "Slack",
  does: "Reads the Slack threads you link.",
  state: "planned",
  on: false,
  setup: [],
};

export const SIGN_IN = "https://www.figma.com/oauth?client_id=client-sample";

export const FIGMA: Plugin = {
  name: "figma",
  title: "Figma",
  does: "Reads the Figma pages you link.",
  connect: "You sign in on the Figma site and copy no key",
  state: "off",
  on: false,
  setup: [
    { key: "account", label: "Figma account", kind: "oauth", help: "Sign in on the Figma site." },
  ],
};

export function hexLine(address: string): string {
  return `BRAIN_URL=${address} bash /engine/hex-to-brain.sh`;
}

export function hexWith(address: string): Plugin {
  return stored({ ...HEX, on: true }, { brain_url: address });
}

function isBad({ key, value }: PluginField): boolean {
  return key.endsWith("_url") && !!value && !/^https?:/.test(value);
}

function stateOf({ state, on, setup }: Plugin, held?: string): Plugin["state"] {
  if (state === "planned") return state;
  if (!on) return "off";
  const line = setup.find(({ kind }) => kind === "copy")?.value;
  return setup.some(isBad) || (held && held !== line) ? "broken" : "on";
}

function stored(plugin: Plugin, typed: Record<string, string>, held?: string): Plugin {
  const setup = plugin.setup.map((field): PluginField => {
    const value = typed[field.key];
    if (field.key === "script_line" && typed.brain_url)
      return { ...field, unavailable: undefined, value: hexLine(typed.brain_url) };
    if (value === undefined) return field;
    return field.kind === "secret" ? { ...field, saved: true } : { ...field, value };
  });
  const next = { ...plugin, setup };
  return { ...next, state: stateOf(next, held) };
}

export class FakePlugins {
  plugins: Plugin[];
  held: Record<string, string | undefined> = {};
  fault: "offline" | number | null = null;
  sent: PluginChange[] = [];

  constructor(...plugins: Plugin[]) {
    this.plugins = plugins;
    vi.stubGlobal("fetch", this.fetch);
  }

  fetch = async (path: string, init: RequestInit = {}): Promise<Response> => {
    if (this.fault === "offline") throw new TypeError("offline");
    if (path === "/api/update") return reply(200, status());
    if (path === "/api/plugins/connect/figma") return reply(200, { url: SIGN_IN });
    if (path !== "/api/plugins") return reply(404);
    if (this.fault) return reply(this.fault, { error: "No answer" });
    if (init.method !== "PUT") return reply(200, { plugins: this.plugins });
    return reply(200, { plugins: [this.put(JSON.parse(String(init.body)))] });
  };

  private put({ name, ...change }: PluginChange & { name: string }): Plugin {
    this.sent.push(change);
    const plugin = this.plugins.find((one) => one.name === name)!;
    const { on = plugin.on, setup = {}, copied } = change;
    const line = plugin.setup.find(({ key }) => key === copied)?.value;
    this.held[name] = line ?? this.held[name];
    const next = stored({ ...plugin, on }, setup, this.held[name]);
    this.plugins = this.plugins.map((one) => (one.name === name ? next : one));
    return next;
  }
}
