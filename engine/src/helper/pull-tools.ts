import { join } from "node:path";
import { configDir, envFileValue } from "../core/home.ts";

export interface McpCall {
  name: string;
  arguments: Record<string, string>;
}

export interface Reach {
  label: string;
  server: string;
  token: string;
  call: McpCall;
}

interface OutsideTool {
  label: string;
  tokenKey: string;
  serverKey: string;
  server?: string;
  call: (url: URL) => McpCall | undefined;
}

const LOOPBACK = new Set(["127.0.0.1", "localhost", "[::1]"]);

function figmaCall(url: URL): McpCall | undefined {
  const fileKey = url.pathname.match(/^\/(?:design|file|board|proto)\/([A-Za-z0-9]+)/)?.[1];
  const nodeId = url.searchParams.get("node-id")?.replace("-", ":");
  return fileKey ? { name: "get_metadata", arguments: { fileKey, ...(nodeId && { nodeId }) } } : undefined;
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
  figma: { label: "Figma", tokenKey: "FIGMA_TOKEN", serverKey: "FIGMA_MCP_URL", server: "https://mcp.figma.com/mcp", call: figmaCall },
  slack: { label: "Slack", tokenKey: "SLACK_TOKEN", serverKey: "SLACK_MCP_URL", server: "https://mcp.slack.com/mcp", call: slackCall },
  calendar: { label: "Calendar", tokenKey: "GOOGLE_TOKEN", serverKey: "GOOGLE_MCP_URL", call: calendarCall },
  meet: { label: "Meet", tokenKey: "GOOGLE_TOKEN", serverKey: "GOOGLE_MCP_URL", call: meetCall },
};

function outsideEnvPath(): string {
  return process.env.BRAIN_OUTSIDE_ENV || join(configDir(), "outside.env");
}

function safeServer(raw: string | undefined): string | undefined {
  try {
    const url = new URL(raw ?? "");
    return url.protocol === "https:" || (url.protocol === "http:" && LOOPBACK.has(url.hostname)) ? url.href : undefined;
  } catch {
    return undefined;
  }
}

function parsed(link: string): URL | undefined {
  try {
    return new URL(link);
  } catch {
    return undefined;
  }
}

export function reachFor(tool: string, link: string): Reach | undefined {
  const t = TOOLS[tool];
  const url = parsed(link);
  if (!t || !url) return undefined;
  const file = outsideEnvPath();
  const token = envFileValue(file, t.tokenKey)?.trim();
  const server = safeServer(envFileValue(file, t.serverKey)?.trim() || t.server);
  const call = t.call(url);
  return token && server && call ? { label: t.label, server, token, call } : undefined;
}
