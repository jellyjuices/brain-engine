import type { IncomingMessage, ServerResponse } from "node:http";
import { SignInError } from "../../plugins/oauth-http.ts";
import { finishSignIn, startSignIn } from "../../plugins/oauth-sign-in.ts";
import { oauthField } from "../../plugins/plugin-server.ts";
import { HttpError, isDirectLocal } from "../server-auth.ts";
import type { Ctx } from "../server-context.ts";
import { send, TextBody } from "../server-send.ts";
import { manifestFor } from "./plugins.ts";

export const SIGN_IN_BACK = "/oauth/callback";

const asHttp = (e: unknown) => (e instanceof SignInError ? new HttpError(400, e.message) : e);

export async function connectRoute(c: Ctx, rest: string): Promise<{ url: string }> {
  const manifest = manifestFor(decodeURIComponent(rest));
  if (!oauthField(manifest)) throw new HttpError(400, `${manifest.title} has no sign-in.`);
  const redirect = `http://${c.req?.headers.host ?? "127.0.0.1"}${SIGN_IN_BACK}`;
  try {
    return { url: await startSignIn(manifest, redirect) };
  } catch (e) {
    throw asHttp(e);
  }
}

const failPage = (message: string) =>
  new TextBody(`${message} Go back to Brain and try again.\n`, "text/plain; charset=utf-8");

export async function signInBack(req: IncomingMessage, res: ServerResponse): Promise<void> {
  if (!isDirectLocal(req) || req.method !== "GET") return send(res, 404, { error: "Not found." });
  try {
    const name = await finishSignIn(new URL(req.url ?? "/", "http://localhost").searchParams);
    res
      .writeHead(302, { Location: `/settings/plugins/${name}`, "Cache-Control": "no-store" })
      .end();
  } catch (e) {
    const message = e instanceof SignInError ? e.message : "The sign-in did not work.";
    send(res, 400, failPage(message));
  }
}
