import { LOCAL } from "@/lib/storage/keys.ts";

export function lastAiChoice(): boolean | undefined {
  const kept = globalThis.localStorage?.getItem(LOCAL.aiChoice);
  return kept ? kept === "on" : undefined;
}

export function keepAiChoice(ai: boolean) {
  localStorage.setItem(LOCAL.aiChoice, ai ? "on" : "off");
}
