import type { PullResult } from "../capture/pull.ts";
import { type CliContext, fail, out } from "./cli-shared.ts";

function sayPulled({ flags, json }: CliContext, result: PullResult): void {
  if (flags.json) json(result);
  else if (result.pulled) out(`Pulled ${result.pulled} from your devices${result.filed ? ` (${result.filed} added straight to a note)` : ""}.`);
}

export async function pullCommand(c: CliContext): Promise<number> {
  const { root, report } = c;
  const { pull, readRelayConfig, relayEnvPath } = await import("../capture/pull.ts");
  const cfg = readRelayConfig();
  if (!cfg) {
    report({ pulled: 0, configured: false }, `No relay set up yet (${relayEnvPath()}). See resources/phone-setup.md.`);
    return 0;
  }
  try {
    sayPulled(c, await pull(root, cfg));
    return 0;
  } catch (err) {
    return fail((err as Error).message);
  }
}

const MIGRATIONS: Record<string, () => Promise<(root: string, write: boolean, say: (s: string) => void) => number>> = {
  "areas-general": async () => (await import("../../migrations/2026-11-14-areas-general.ts")).runAreasGeneral,
  mindset: async () => (await import("../../migrations/2026-12-10-mindset.ts")).runMindset,
  config: async () => (await import("../../migrations/2026-12-11-config.ts")).runConfig,
  goals: async () => (await import("../../migrations/2026-12-23-goals.ts")).runGoals,
  settings: async () => (await import("../../migrations/2026-12-23-settings.ts")).runSettings,
  tags: async () => (await import("../../migrations/2026-12-29-tags.ts")).runTags,
};

const BY_HAND = new Set(["areas-general", "mindset", "config", "tags"]);

async function migrateAll(root: string, write: boolean): Promise<number> {
  for (const [name, load] of Object.entries(MIGRATIONS)) {
    if (BY_HAND.has(name)) continue;
    const code = (await load())(root, write, out);
    if (code) return code;
  }
  return 0;
}

export async function migrateCommand(c: CliContext): Promise<number> {
  const { root, args, flags } = c;
  if (flags.all) return migrateAll(root, !!flags.write);
  const load = MIGRATIONS[args[0] ?? ""];
  if (!load) return fail(`Name a migration: ${Object.keys(MIGRATIONS).join(", ")}. Dry run by default; add --write to apply.`);
  return (await load())(root, !!flags.write, out);
}

export async function killCommand(c: CliContext): Promise<number> {
  const { flags, json } = c;
  const { stopService } = await import("./service.ts");
  const result = await stopService();
  flags.json ? json(result) : result.lines.forEach((l) => out(l));
  return result.ok ? 0 : 1;
}

async function startInBackground(c: CliContext): Promise<number> {
  const { startService } = await import("./service.ts");
  const result = await startService();
  c.flags.json ? c.json(result) : result.lines.forEach((l) => out(l));
  return result.ok ? 0 : 1;
}

async function serveHere(c: CliContext): Promise<number> {
  const { serve } = await import("./server.ts");
  const port = c.flags.port ? Number(c.flags.port) : undefined;
  try {
    return await serve(c.root, { host: c.flags.host, port });
  } catch (err) {
    return fail((err as Error).message);
  }
}

export async function serveCommand(c: CliContext): Promise<number> {
  const { runsInBackground } = await import("../core/job-control.ts");
  const here = c.flags.foreground || runsInBackground();
  return here ? serveHere(c) : startInBackground(c);
}
