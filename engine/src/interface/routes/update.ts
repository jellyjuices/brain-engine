import { engineLayout } from "../../core/engine-layout.ts";
import { checkForUpdate, engineVersion, readUpdate, updateRepo } from "../../core/update.ts";
import { blockedReason, startUpdate, type UpdateSetting } from "../../core/update-start.ts";
import { shownRun } from "../../core/update-state.ts";
import { realSystem, UpdateError } from "../../core/update-system.ts";
import type { UpdateResponse } from "../api-types.ts";
import { HttpError } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";

export function updateRoute(c: Ctx, _rest = "", layout = engineLayout()): UpdateResponse {
  const saved = readUpdate(c.root);
  return {
    current: engineVersion(),
    latest: saved?.latest ?? null,
    notes: saved?.notes ?? "",
    checked: saved?.checked ?? null,
    blocked: blockedReason(layout),
    run: shownRun(c.root),
  };
}

export function startUpdateRoute(c: Ctx, _rest = "", own: Partial<UpdateSetting> = {}): UpdateResponse {
  const setting = { brain: c.root, layout: engineLayout(), system: realSystem(), ...own };
  try {
    startUpdate(setting, readUpdate(c.root)?.latest);
  } catch (err) {
    if (err instanceof UpdateError) throw new HttpError(409, err.message);
    throw err;
  }
  return updateRoute(c, "", setting.layout);
}

export async function checkUpdateRoute(c: Ctx): Promise<UpdateResponse> {
  if (!updateRepo()) throw new HttpError(409, "No update address is set. Run ops/setup.sh on the home server.");
  if (!(await checkForUpdate(c.root))) throw new HttpError(502, "The home server could not check for a new version. Try again later.");
  return updateRoute(c);
}
