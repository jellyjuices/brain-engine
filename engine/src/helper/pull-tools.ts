import { mcpServer, oauthField } from "../plugins/plugin-server.ts";
import { pluginOn } from "../plugins/plugin-state.ts";
import { loadPlugins } from "../plugins/plugins.ts";

export interface McpCall {
  name: string;
  arguments: Record<string, string>;
}

export interface Reach {
  label: string;
  plugin: string;
  server: string;
  call: McpCall;
}

interface OutsideTool {
  label: string;
  plugin: string;
  call: (url: URL) => McpCall | undefined;
}

const FIGMA_PATH = /^\/(design|file|board|proto)\/([A-Za-z0-9]+)(?:\/branch\/([A-Za-z0-9]+))?/;

function figmaCall(url: URL): McpCall | undefined {
  const m = url.pathname.match(FIGMA_PATH);
  if (!m) return undefined;
  const nodeId = url.searchParams.get("node-id")?.replaceAll("-", ":");
  const name = m[1] === "board" ? "get_figjam" : "get_metadata";
  return { name, arguments: { fileKey: m[3] ?? m[2], ...(nodeId && { nodeId }) } };
}

function slackCall(url: URL): McpCall | undefined {
  const m = url.pathname.match(/^\/archives\/([A-Z0-9]+)\/p(\d{10})(\d{6})/);
  if (!m) return undefined;
  const thread = url.searchParams.get("thread_ts");
  return { name: "slack_read_thread", arguments: { channel_id: m[1], message_ts: thread ?? `${m[2]}.${m[3]}` } };
}

function calendarCall(url: URL): McpCall | undefined {
  const eid = url.searchParams.get("eid");
  const id = eid ? Buffer.from(eid, "base64url").toString("utf8").split(" ")[0] : undefined;
  return id ? { name: "get_event", arguments: { event_id: id } } : undefined;
}

function meetCall(url: URL): McpCall | undefined {
  const code = url.pathname.match(/^\/([a-z]{3}-[a-z]{4}-[a-z]{3})\b/)?.[1];
  return code ? { name: "get_meeting", arguments: { meeting_code: code } } : undefined;
}

const TOOLS: Record<string, OutsideTool> = {
  figma: { label: "Figma", plugin: "figma", call: figmaCall },
  slack: { label: "Slack", plugin: "slack", call: slackCall },
  calendar: { label: "Calendar", plugin: "google", call: calendarCall },
  meet: { label: "Meet", plugin: "google", call: meetCall },
};

function parsed(link: string): URL | undefined {
  try {
    return new URL(link);
  } catch {
    return undefined;
  }
}

function serverOf(plugin: string): string | undefined {
  const manifest = loadPlugins().find((m) => m.name === plugin);
  return manifest && pluginOn(plugin) ? mcpServer(plugin, oauthField(manifest)) : undefined;
}

export function reachFor(tool: string, link: string): Reach | undefined {
  const t = TOOLS[tool];
  const url = parsed(link);
  if (!t || !url) return undefined;
  const call = t.call(url);
  const server = call && serverOf(t.plugin);
  return call && server ? { label: t.label, plugin: t.plugin, server, call } : undefined;
}
