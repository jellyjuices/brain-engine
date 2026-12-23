import { checkUpdate, readUpdate } from "../../core/updates.ts";
import type { UpdateStatus } from "../api-types-update.ts";
import { HttpError } from "../server-auth.ts";
import { type Ctx, text } from "../server-context.ts";
import { UpdateError } from "../../update/outside.ts";
import { startApp, startUpdate } from "../../update/update.ts";

export function updateRoute(c: Ctx): UpdateStatus {
  return readUpdate(c.root);
}

export async function checkUpdateRoute(c: Ctx): Promise<UpdateStatus> {
  const result = await checkUpdate(c.root);
  if (result === "no-feed") throw new HttpError(409, "No release address is set. Run ops/setup.sh on the home server.");
  return readUpdate(c.root);
}

function started(c: Ctx, start: () => void): UpdateStatus {
  try {
    start();
  } catch (err) {
    if (err instanceof UpdateError) throw new HttpError(409, err.message);
    throw err;
  }
  return readUpdate(c.root);
}

export function startUpdateRoute(c: Ctx): UpdateStatus {
  const version = text(c.body.version, "version")!;
  return started(c, () => startUpdate(c.root, version));
}

export const startAppRoute = (c: Ctx) => started(c, () => startApp(c.root));
