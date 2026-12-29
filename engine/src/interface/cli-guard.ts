import { readFileSync } from "node:fs";
import { text } from "node:stream/consumers";
import { DEFAULT_PORT, tokenPath } from "./server-auth.ts";

const WAIT_MS = 10_000;
const BLOCK = 2;
const SENT = ["file_path", "notebook_path", "path", "pattern", "command", "-i", "multiline"];
const NO_ANSWER = "brain serve did not answer, so Claude Code cannot use this folder. The owner can start it with: brain serve";

const server = () => process.env.BRAIN_GUARD_URL || `http://127.0.0.1:${DEFAULT_PORT}`;
const projectOr = (cwd: string) => process.env.CLAUDE_PROJECT_DIR || cwd;

interface Hooked {
  tool_name: string;
  cwd: string;
  tool_input: Record<string, unknown>;
}

function asked({ tool_name, cwd, tool_input }: Hooked): string {
  const input = Object.fromEntries(Object.entries(tool_input).filter(([name]) => SENT.includes(name)));
  return JSON.stringify({ tool: tool_name, cwd, project: projectOr(cwd), input });
}

async function refusal(): Promise<string | undefined> {
  const res = await fetch(`${server()}/api/tool-check`, {
    method: "POST",
    headers: { Authorization: `Bearer ${readFileSync(tokenPath(), "utf8").trim()}`, "Content-Type": "application/json" },
    body: asked(JSON.parse(await text(process.stdin)) as Hooked),
    signal: AbortSignal.timeout(WAIT_MS),
  });
  if (!res.ok) throw new Error(NO_ANSWER);
  return ((await res.json()) as { refused?: string }).refused;
}

export async function guardCommand(): Promise<number> {
  const refused = await refusal().catch(() => NO_ANSWER);
  if (!refused) return 0;
  process.stderr.write(`${refused}\n`);
  return BLOCK;
}
