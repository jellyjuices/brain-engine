import { changeFiles } from "../../core/log.ts";
import { checkLook, type Look, readLook, writeLook } from "../../core/look.ts";
import { afterWrite, asUserError, type Ctx } from "../server-context.ts";

const LOOK_PATH = "me/look.json";

export function getLook(c: Ctx): { look: Look | null } {
  return { look: readLook(c.root) };
}

export function putLook(c: Ctx): { look: Look } {
  const look = asUserError(() => checkLook(c.body));
  afterWrite(c.root, () => changeFiles(c.root, [LOOK_PATH], `look: saved ${LOOK_PATH}`, () => writeLook(c.root, look)));
  return { look };
}
