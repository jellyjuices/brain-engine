import { AsyncLocalStorage } from "node:async_hooks";
import { relative, resolve } from "node:path";
import { HttpError } from "../interface/server-auth.ts";
import type { Caller } from "../interface/api-types.ts";

const INSTRUCTION_NAMES = new Set(["claude.md", "claude.local.md", "agents.md"]);
const agentRoot = new AsyncLocalStorage<string>();

export function runAs<T>(caller: Caller | undefined, root: string, fn: () => T): T {
  return caller === "agent" ? agentRoot.run(root, fn) : fn();
}

function isInstructionFile(path: string): boolean {
  const parts = path.split(/[\\/]/).map((part) => part.normalize("NFKC").toLowerCase());
  return parts.includes(".claude") || INSTRUCTION_NAMES.has(parts[parts.length - 1]);
}

export function refuseAgentWrite(path: string): void {
  const root = agentRoot.getStore();
  if (root !== undefined && isInstructionFile(relative(root, resolve(root, path)))) throw new HttpError(403, "An agent may not write an instruction file.");
}
