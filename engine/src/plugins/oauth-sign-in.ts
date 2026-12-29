import { createHash, randomBytes } from "node:crypto";
import { type AuthServer, type Client, clientFor, discover } from "./oauth-discover.ts";
import { postForm, SignInError } from "./oauth-http.ts";
import { saveTokens, tokenFile } from "./oauth-token.ts";
import { mcpServer, oauthField } from "./plugin-server.ts";
import { type PluginManifest, readPluginSaved, writePluginSaved } from "./plugins.ts";

const WAIT_MS = 10 * 60_000;

interface Waiting {
  manifest: PluginManifest;
  verifier: string;
  redirect: string;
  auth: AuthServer;
  client: Client;
  made: number;
}

const waiting = new Map<string, Waiting>();

const random = () => randomBytes(32).toString("base64url");
const challenge = (verifier: string) => createHash("sha256").update(verifier).digest("base64url");

function dropOld(now: number): void {
  for (const [state, wait] of waiting) if (now - wait.made > WAIT_MS) waiting.delete(state);
}

export async function startSignIn(manifest: PluginManifest, redirect: string): Promise<string> {
  const server = mcpServer(manifest.name, oauthField(manifest));
  if (!server) throw new SignInError(`${manifest.title} has no address to sign in to yet.`);
  const auth = await discover(server, manifest.title);
  const client = await clientFor(manifest.name, manifest.title, auth, redirect);
  const state = random();
  const verifier = random();
  dropOld(Date.now());
  waiting.set(state, { manifest, verifier, redirect, auth, client, made: Date.now() });
  const url = new URL(auth.authorize);
  const query = {
    response_type: "code",
    client_id: client.id,
    redirect_uri: redirect,
    code_challenge: challenge(verifier),
    code_challenge_method: "S256",
    state,
    resource: auth.resource,
    ...(auth.scope && { scope: auth.scope }),
  };
  for (const [key, value] of Object.entries(query)) url.searchParams.set(key, value);
  return url.href;
}

function turnOn(name: string): void {
  const all = readPluginSaved();
  const had = all[name] ?? { on: false, setup: {} };
  writePluginSaved({ ...all, [name]: { ...had, on: true } });
}

function waitFor(state: string | null): Waiting {
  const wait = state ? waiting.get(state) : undefined;
  if (state) waiting.delete(state);
  if (!wait || Date.now() - wait.made > WAIT_MS) throw new SignInError("This sign-in is too old.");
  return wait;
}

export async function finishSignIn(query: URLSearchParams): Promise<string> {
  const { manifest, verifier, redirect, auth, client } = waitFor(query.get("state"));
  const code = query.get("code");
  if (!code) throw new SignInError(`${manifest.title} did not sign you in.`);
  const grant = {
    token_url: auth.token,
    client_id: client.id,
    client_secret: client.secret,
    resource: auth.resource,
  };
  const answer = await postForm(auth.token, {
    grant_type: "authorization_code",
    code,
    redirect_uri: redirect,
    code_verifier: verifier,
    client_id: client.id,
    client_secret: client.secret,
    resource: auth.resource,
  });
  const file = tokenFile(manifest.name);
  if (!file || !saveTokens(file, grant, answer))
    throw new SignInError(`${manifest.title} did not send a token.`);
  turnOn(manifest.name);
  return manifest.name;
}
