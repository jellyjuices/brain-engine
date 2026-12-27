import { claudeFile, CLAUDE_FILE_NAME } from "../../agent/claude-file.ts";
import { lastCall } from "../../agent/last-call.ts";
import { type LinkedAgent, linkedAgent } from "../../agent/linked.ts";
import { agentTokenPath, readAgentToken } from "../server-agent.ts";
import type { Ctx } from "../server-context.ts";

interface LinkedAgentResponse extends LinkedAgent {
  has_token: boolean;
  last_call: string | null;
}

interface ClaudeFileResponse {
  name: string;
  type: string;
  file: string;
}

export function linkedAgentRoute(c: Ctx): LinkedAgentResponse {
  return { ...linkedAgent(), has_token: !!readAgentToken(c.agentFile ?? agentTokenPath()), last_call: lastCall() };
}

export function claudeFileRoute(c: Ctx): ClaudeFileResponse {
  return { name: CLAUDE_FILE_NAME, type: "application/zip", file: claudeFile(c.root).toString("base64") };
}
