import type { UpdateStatus } from "./api-types-update.ts";
import { checkUpdate, readUpdate } from "../core/updates.ts";
import { type CliContext, fail } from "./cli-shared.ts";

const summary = (s: UpdateStatus) => (s.ready ? `Update ready: ${s.latest}` : `No update. This is version ${s.current}.`);

export async function updateCommand(c: CliContext): Promise<number> {
  if (!c.flags.check) return fail("Use: brain update --check");
  const result = await checkUpdate(c.root);
  if (result === "failed") return fail("The update check did not work. It runs again tomorrow.");
  const status = readUpdate(c.root);
  c.report(status, result === "no-feed" ? "No release address is set. Run ops/setup.sh." : summary(status));
  return 0;
}
