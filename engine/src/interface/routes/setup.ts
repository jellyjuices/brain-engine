import { readSettings, writeSettings } from "../../intake/settings.ts";
import { HttpError } from "../server-auth.ts";
import { asUserError, type Ctx } from "../server-context.ts";

const STATES = ["open", "done"];
const PARTS = ["agent", "intake", "devices"];

interface Setup {
  state: string;
  skipped: string[];
}

const NEVER_OPENED: Setup = { state: "done", skipped: [] };

export function getSetup(c: Ctx): Setup {
  const { setup } = asUserError(() => readSettings(c.root));
  return { ...NEVER_OPENED, ...(setup as Partial<Setup> | undefined) };
}

function checked({ state, skipped }: Record<string, unknown>): Setup {
  if (typeof state !== "string" || !STATES.includes(state)) throw new HttpError(400, `"state" must be one of: ${STATES.join(", ")}.`);
  if (!Array.isArray(skipped) || !skipped.every((part) => PARTS.includes(part))) throw new HttpError(400, `"skipped" must be a list of: ${PARTS.join(", ")}.`);
  return { state, skipped: [...new Set<string>(skipped)] };
}

export function putSetup(c: Ctx): Setup {
  const setup = checked(c.body);
  asUserError(() => writeSettings(c.root, { ...readSettings(c.root), setup }));
  return setup;
}
