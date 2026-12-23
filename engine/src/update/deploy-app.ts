import { existsSync } from "node:fs";
import { join } from "node:path";
import { webEnvPath } from "../core/home.ts";
import type { Job } from "./job.ts";
import { must } from "./outside.ts";

const NO_SETTINGS = "The settings for the app on your devices are not complete.";
const NO_TABLES = "The online store for your devices did not change, so the new app did not go out.";
const NOT_SENT = "The new app did not reach your devices.";

export function deployApp({ root, outside }: Job, dir: string): void {
  if (!existsSync(webEnvPath())) return outside.log("There is no web.env, so there is no app to put online.");
  const worker = join(dir, "worker");
  const wrangler = join(dir, "node_modules", ".bin", "wrangler");
  const opts = { cwd: worker, env: { BRAIN_HOME: root }, minutes: 10 };
  must(outside, NO_SETTINGS, "bash", [join(worker, "write-config.sh")], opts);
  must(outside, NO_TABLES, wrangler, ["d1", "execute", "brain_inbox", "--remote", "--config", join(worker, "wrangler.toml"), "--file", join(worker, "schema.sql")], opts);
  must(outside, NOT_SENT, wrangler, ["deploy"], opts);
}
