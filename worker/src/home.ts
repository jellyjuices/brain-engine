import type { Env } from "./auth.ts";

export function homeConfigured(env: Env): boolean {
  return Boolean(env.HOME || env.MAC_ORIGIN);
}

export function fetchFromHome(
  env: Env,
  pathAndSearch: string,
  init: RequestInit,
): Promise<Response> {
  if (env.HOME) return env.HOME.fetch(`http://home${pathAndSearch}`, init);
  return fetch(`${env.MAC_ORIGIN!.replace(/\/+$/, "")}${pathAndSearch}`, init);
}
