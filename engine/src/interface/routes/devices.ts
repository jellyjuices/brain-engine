import { askRelay, readRelayConfig } from "../../capture/pull.ts";
import { HttpError } from "../server-auth.ts";
import { type Ctx, readBody } from "../server-context.ts";

const DEVICES = "/relay/devices";
const CLAIMS = "/relay/claims";
const ANSWER_LIMIT_MS = 8_000;
const NOT_ONLINE = "This brain is not online yet.";
const NO_ANSWER = "Your brain did not answer online. Try again.";
const WRONG_RELAY_TOKEN = "Your brain online did not accept the relay token. Run the setup again.";

type Answer = Record<string, unknown>;

interface Reply {
  status: number;
  data: Answer;
}

async function answerOf(asked: Promise<Response>): Promise<Reply> {
  try {
    const res = await asked;
    return { status: res.status, data: (await res.json()) as Answer };
  } catch {
    throw new HttpError(503, NO_ANSWER, { offline: true });
  }
}

async function askWorker(method: string, path: string, body?: Answer): Promise<Answer> {
  const cfg = readRelayConfig();
  if (!cfg) throw new HttpError(409, NOT_ONLINE);
  const init = { method, redirect: "error", signal: AbortSignal.timeout(ANSWER_LIMIT_MS), ...(body && { body: JSON.stringify(body) }) } as const;
  const { status, data } = await answerOf(askRelay(cfg, path, init));
  if (status === 401) throw new HttpError(502, WRONG_RELAY_TOKEN);
  if (status >= 400) throw new HttpError(status, typeof data?.error === "string" ? data.error : NO_ANSWER);
  return data;
}

export const devicesRoute = (): Promise<Answer> => askWorker("GET", DEVICES);

export const renameDeviceRoute = async (c: Ctx, id: string): Promise<Answer> => askWorker("PATCH", `${DEVICES}/${encodeURIComponent(id)}`, await readBody(c.req!));

export const deleteDeviceRoute = (_: Ctx, id: string): Promise<Answer> => askWorker("DELETE", `${DEVICES}/${encodeURIComponent(id)}`);

export const pairClaimsRoute = (): Promise<Answer> => askWorker("GET", CLAIMS);

export const approveClaimRoute = (_: Ctx, id: string): Promise<Answer> => askWorker("POST", `${CLAIMS}/${encodeURIComponent(id)}`);

export const refuseClaimRoute = (_: Ctx, id: string): Promise<Answer> => askWorker("DELETE", `${CLAIMS}/${encodeURIComponent(id)}`);

export const pairCodeRoute = (): Promise<Answer> => askWorker("POST", "/api/pair/code");
