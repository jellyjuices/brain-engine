import { existsSync, readFileSync } from "node:fs";
import { writePrivate } from "../core/private-file.ts";
import { keyFile } from "./plugin-values.ts";
import { oauthField } from "./plugin-server.ts";
import { type Json, postForm, textOf } from "./oauth-http.ts";
import { loadPlugins } from "./plugins.ts";

const EARLY_MS = 60_000;

interface Grant {
  token_url: string;
  client_id: string;
  client_secret?: string;
  resource: string;
}

export interface Tokens extends Grant {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
}

export function tokenFile(name: string): string | undefined {
  const manifest = loadPlugins().find((m) => m.name === name);
  const field = manifest && oauthField(manifest);
  return field && keyFile(name, field.key);
}

function readTokens(file: string): Tokens | undefined {
  if (!existsSync(file)) return undefined;
  try {
    const tokens = JSON.parse(readFileSync(file, "utf8")) as Tokens;
    return textOf(tokens.access_token) ? tokens : undefined;
  } catch {
    return undefined;
  }
}

export function saveTokens(
  file: string,
  grant: Grant,
  answer: Json | undefined,
  had?: Tokens,
): Tokens | undefined {
  const access = textOf(answer?.access_token);
  if (!access) return undefined;
  const refresh = textOf(answer?.refresh_token) ?? had?.refresh_token;
  const life = typeof answer?.expires_in === "number" ? answer.expires_in : undefined;
  const tokens: Tokens = {
    ...grant,
    access_token: access,
    ...(refresh && { refresh_token: refresh }),
    ...(life && { expires_at: Date.now() + life * 1000 }),
  };
  writePrivate(file, `${JSON.stringify(tokens, null, 2)}\n`);
  return tokens;
}

const fresh = (tokens: Tokens) => !tokens.expires_at || tokens.expires_at - EARLY_MS > Date.now();

async function refreshed(file: string, had: Tokens): Promise<Tokens | undefined> {
  if (!had.refresh_token) return undefined;
  const { token_url, client_id, client_secret, resource } = had;
  const answer = await postForm(token_url, {
    grant_type: "refresh_token",
    refresh_token: had.refresh_token,
    client_id,
    client_secret,
    resource,
  });
  return saveTokens(file, { token_url, client_id, client_secret, resource }, answer, had);
}

export async function accessToken(name: string): Promise<string | undefined> {
  const file = tokenFile(name);
  const had = file && readTokens(file);
  if (!file || !had) return undefined;
  if (fresh(had)) return had.access_token;
  return (await refreshed(file, had))?.access_token;
}
