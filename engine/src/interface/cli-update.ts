import { checkUpdate, readUpdate } from "../core/updates.ts";
import { type CliContext, fail } from "./cli-shared.ts";

export async function updateCommand(c: CliContext): Promise<number> {
  if (!c.flags.check) return fail("Use: brain update --check");
  const result = await checkUpdate(c.root);
  if (result === "failed") return fail("The update check did not work. It runs again tomorrow.");
  const status = readUpdate(c.root);
  if (result === "no-feed") c.report(status, "No release address is set. Run ops/setup.sh.");
  else c.report(status, status.ready ? `Update ready: ${status.latest}` : `No update. This is version ${status.current}.`);
  return 0;
}
