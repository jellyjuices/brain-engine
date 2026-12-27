import { isAppKind, type LinkedAgent, linkedAgent } from "../../agent/linked.ts";
import { isModelName, pickedUrl } from "../../helper/config.ts";
import { findModels, type FoundModel } from "../../helper/find-models.ts";
import { linkApp, linkModel } from "../../helper/link-model.ts";
import { HelperError } from "../../helper/runner.ts";
import { HttpError } from "../server-auth.ts";
import { type Ctx, readBody, text } from "../server-context.ts";

export async function modelsRoute(): Promise<{ models: FoundModel[] }> {
  return { models: await findModels() };
}

function failedCheck(err: unknown): unknown {
  return err instanceof HelperError ? new HttpError(err.reason === "aiOff" ? 409 : 400, err.message, { reason: err.reason }) : err;
}

export async function linkAgentRoute(c: Ctx): Promise<LinkedAgent> {
  const body = await readBody(c.req!);
  const kind = text(body.kind, "kind");
  if (isAppKind(kind)) {
    await linkApp(kind);
    return linkedAgent();
  }
  if (kind !== "local") throw new HttpError(400, `"kind" must be local, claude or other.`);
  const url = pickedUrl(text(body.url, "url")!);
  if (!url) throw new HttpError(400, "The address must be on your home server, like http://127.0.0.1:8080.");
  const model = text(body.model, "model")!;
  if (!isModelName(model)) throw new HttpError(400, "That model name is not valid.");
  const name = model.trim();
  await linkModel(url, name).catch((err: unknown) => {
    throw failedCheck(err);
  });
  return { kind: "local", name };
}
