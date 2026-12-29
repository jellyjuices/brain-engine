import { runAs } from "../core/agent-writes.ts";
import { withoutLocked } from "../core/without-locked.ts";
import type { Caller } from "./api-types.ts";

export const asCaller = <T>(caller: Caller, root: string, fn: () => T): T => (caller === "agent" ? runAs(caller, root, () => withoutLocked(root, fn)) : fn());
