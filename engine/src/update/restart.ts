import { DEFAULT_PORT } from "../interface/server-auth.ts";
import { type ServiceDeps, startService, unloadJob } from "../interface/service.ts";
import type { Job } from "./job.ts";
import { UpdateError } from "./outside.ts";

const HEALTH = `http://127.0.0.1:${DEFAULT_PORT}/api/health`;
const HEALTH_LIMIT_MS = 1000;
const START_ROUNDS = 8;

async function answers(send: typeof fetch, version: string): Promise<boolean> {
  try {
    const res = await send(HEALTH, { signal: AbortSignal.timeout(HEALTH_LIMIT_MS) });
    return res.ok && ((await res.json()) as { version?: unknown }).version === version;
  } catch {
    return false;
  }
}

export const service = ({ outside, agentsDir }: Job, version: string) =>
  ({
    run: (args) => outside.run("launchctl", args),
    sleep: outside.sleep,
    agentsDir,
    health: () => answers(outside.fetch, version),
  }) satisfies ServiceDeps;

export async function stopServer(job: Job): Promise<void> {
  if (!(await unloadJob("com.brain.serve", service(job, job.to)))) throw new UpdateError("The server did not stop, so the update could not go on.");
}

export async function startServer(job: Job, version: string): Promise<boolean> {
  const { lines } = await startService(service(job, version));
  const up = await answers(job.outside.fetch, version);
  if (!up) job.outside.log(lines.join("\n"));
  return up;
}

export async function waitForServer(job: Job, version: string): Promise<boolean> {
  if (await answers(job.outside.fetch, version)) return true;
  for (let round = 0; round < START_ROUNDS; round++) if (await startServer(job, version)) return true;
  return false;
}
