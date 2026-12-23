import { existsSync } from "node:fs";
import { join } from "node:path";
import { webEnvPath } from "../core/home.ts";
import type { Job } from "./job.ts";
import { must } from "./outside.ts";

const NO_SETTINGS = "The settings for the app on your devices are not complete.";
const NOT_SENT = "The new app did not reach your devices.";

export function deployApp({ root, outside }: Job, dir: string): void {
  if (!existsSync(webEnvPath())) return outside.log("There is no web.env, so there is no app to put online.");
  const worker = join(dir, "worker");
  const env = { BRAIN_HOME: root };
  must(outside, NO_SETTINGS, "bash", [join(worker, "write-config.sh")], { env });
  must(outside, NOT_SENT, join(dir, "node_modules", ".bin", "wrangler"), ["deploy"], { cwd: worker, env, minutes: 10 });
}
