import { OWNER_BY } from "../../core/owner.ts";
import { LENSES, lensPrivacy, type Privacy, setLensPrivacy } from "../../intake/lenses.ts";
import { HttpError } from "../server-auth.ts";
import { afterWrite, asUserError, type Ctx, text } from "../server-context.ts";

const BUILT_FROM_THE_OTHERS = "profile";
const PARTS = LENSES.map((lens) => lens.slug).filter((slug) => slug !== BUILT_FROM_THE_OTHERS);

export interface IntakePrivacy {
  parts: { part: string; level: Privacy }[];
}

export const getIntakePrivacy = (c: Ctx): IntakePrivacy => ({ parts: PARTS.map((part) => ({ part, level: lensPrivacy(c.root, part) })) });

export function putIntakePrivacy(c: Ctx): IntakePrivacy {
  const part = text(c.body.part, "part")!;
  const level = text(c.body.level, "level")!;
  if (!PARTS.includes(part)) throw new HttpError(400, `"part" must be one of: ${PARTS.join(", ")}.`);
  asUserError(() => afterWrite(c.root, () => setLensPrivacy(c.root, part, level, OWNER_BY)));
  return getIntakePrivacy(c);
}
