import { outsideValue, safeServer } from "./plugin-server.ts";
import { challengeOf, getJson, type Json, postJson, SignInError, textOf } from "./oauth-http.ts";

export interface AuthServer {
  authorize: string;
  token: string;
  register?: string;
  resource: string;
  scope?: string;
}

export interface Client {
  id: string;
  secret?: string;
}

function wellKnown(at: string, name: string): string[] {
  const url = new URL(at);
  const path = url.pathname.replace(/\/$/, "");
  const root = `${url.origin}/.well-known/${name}`;
  return path ? [`${root}${path}`, root] : [root];
}

async function firstJson(urls: string[]): Promise<Json | undefined> {
  for (const url of urls) {
    const found = await getJson(url);
    if (found) return found;
  }
  return undefined;
}

async function resourceMeta(server: string): Promise<Json | undefined> {
  const pointed = safeServer(await challengeOf(server));
  return firstJson([
    ...(pointed ? [pointed] : []),
    ...wellKnown(server, "oauth-protected-resource"),
  ]);
}

const scopeOf = (meta: Json | undefined) => {
  const scopes = meta?.scopes_supported;
  return Array.isArray(scopes) && scopes.every((s) => typeof s === "string")
    ? scopes.join(" ")
    : undefined;
};

export async function discover(server: string, title: string): Promise<AuthServer> {
  const meta = await resourceMeta(server);
  const listed = Array.isArray(meta?.authorization_servers) ? meta.authorization_servers : [];
  const issuer = safeServer(textOf(listed[0])) ?? new URL(server).origin;
  const found = await firstJson([
    ...wellKnown(issuer, "oauth-authorization-server"),
    ...wellKnown(issuer, "openid-configuration"),
  ]);
  const authorize = safeServer(textOf(found?.authorization_endpoint));
  const token = safeServer(textOf(found?.token_endpoint));
  if (!authorize || !token) throw new SignInError(`${title} did not say how to sign in.`);
  const register = safeServer(textOf(found?.registration_endpoint));
  const resource = safeServer(textOf(meta?.resource)) ?? server;
  return {
    authorize,
    token,
    resource,
    ...(register && { register }),
    ...(scopeOf(meta) && { scope: scopeOf(meta) }),
  };
}

const REGISTRATION = {
  client_name: "Brain",
  grant_types: ["authorization_code", "refresh_token"],
  response_types: ["code"],
  token_endpoint_auth_method: "none",
};

export async function clientFor(
  name: string,
  title: string,
  auth: AuthServer,
  redirect: string,
): Promise<Client> {
  const own = outsideValue(name, "CLIENT_ID");
  if (own) return { id: own, secret: outsideValue(name, "CLIENT_SECRET") };
  if (!auth.register)
    throw new SignInError(`${title} needs a client id from its developer site first.`);
  const made = await postJson(auth.register, { ...REGISTRATION, redirect_uris: [redirect] });
  const id = textOf(made?.client_id);
  if (!id) throw new SignInError(`${title} did not take Brain as a new app.`);
  const secret = textOf(made?.client_secret);
  return { id, ...(secret && { secret }) };
}
