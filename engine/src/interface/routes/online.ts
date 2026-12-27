import { runsUnderAgent } from "../../online/outside.ts";
import { readOnline } from "../../online/run.ts";
import { startSignIn } from "../../online/sign-in.ts";
import type { OnlineState } from "../api-types-online.ts";
import { HttpError } from "../server-auth.ts";

const UNDER_AGENT = "An AI agent started Brain, so it cannot change Cloudflare. Start Brain yourself, then try again.";

export const onlineRoute = (): OnlineState => readOnline();

export async function signInRoute(): Promise<OnlineState> {
  if (await runsUnderAgent()) throw new HttpError(403, UNDER_AGENT);
  return startSignIn();
}
