import { readFileSync } from "node:fs";
import { join } from "node:path";
import { configDir } from "../core/home.ts";
import { writePrivate } from "../core/private-file.ts";
import { savedHelperConfig } from "../helper/config.ts";

const APP_NAMES = { claude: "Claude", other: "Your AI app" } as const;

export type AppKind = keyof typeof APP_NAMES;

export interface LinkedAgent {
  kind: "local" | AppKind | "none";
  name: string | null;
}

export const isAppKind = (value: unknown): value is AppKind => typeof value === "string" && Object.hasOwn(APP_NAMES, value);

const agentPath = () => join(configDir(), "agent.json");

function savedApp(): AppKind | undefined {
  try {
    const { kind } = JSON.parse(readFileSync(agentPath(), "utf8")) as { kind?: unknown };
    return isAppKind(kind) ? kind : undefined;
  } catch {
    return undefined;
  }
}

export const saveApp = (kind: AppKind) => writePrivate(agentPath(), `${JSON.stringify({ kind })}\n`);

export function linkedAgent(): LinkedAgent {
  const model = savedHelperConfig()?.model;
  if (model) return { kind: "local", name: model };
  const kind = savedApp();
  return kind ? { kind, name: APP_NAMES[kind] } : { kind: "none", name: null };
}
