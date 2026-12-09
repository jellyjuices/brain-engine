import { fixFileNames } from "../../core/file-names.ts";
import { afterWrite, type Ctx } from "../server-context.ts";

export function fileNamesRoute(c: Ctx) {
  const write = c.body.write === true;
  return write ? afterWrite(c.root, () => fixFileNames(c.root, true)) : fixFileNames(c.root, false);
}
