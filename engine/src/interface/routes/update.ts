import { engineVersion, readUpdate } from "../../core/update.ts";
import type { UpdateResponse } from "../api-types.ts";
import type { Ctx } from "../server-context.ts";

export function updateRoute(c: Ctx): UpdateResponse {
  const saved = readUpdate(c.root);
  return { current: engineVersion(), latest: saved?.latest ?? null, notes: saved?.notes ?? "", checked: saved?.checked ?? null };
}
