import { checkUpdate, readUpdate } from "../../core/updates.ts";
import type { UpdateStatus } from "../api-types-update.ts";
import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";

export function updateRoute(c: Ctx): UpdateStatus {
  return readUpdate(c.root);
}

export async function checkUpdateRoute(c: Ctx): Promise<UpdateStatus> {
  const result = await checkUpdate(c.root);
  if (result === "no-feed") throw new HttpError(409, "No release address is set. Run ops/setup.sh on the home server.");
  if (result === "failed") throw new HttpError(502, "The update check did not work. Try again later.");
  return readUpdate(c.root);
}
