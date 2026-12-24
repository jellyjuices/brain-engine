import { vi } from "vitest";
import { closeAllLayers, resetLayers } from "@/lib/platform/back-stack.ts";

const LONGER_THAN_A_SHEET_LEAVES_MS = 200;

async function sheetHostsAreGone(): Promise<void> {
  const isEmpty = () => document.querySelector("body > div") === null;
  const limit = { timeout: LONGER_THAN_A_SHEET_LEAVES_MS, interval: 10 };
  await vi.waitUntil(isEmpty, limit).catch(() => undefined);
}

export async function closeSheets(): Promise<void> {
  closeAllLayers();
  await sheetHostsAreGone();
  for (let tries = 0; tries < 3 && document.querySelector("[role=dialog]"); tries++) {
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true });
    document.querySelector("[role=dialog]")?.dispatchEvent(escape);
    await sheetHostsAreGone();
  }
  resetLayers();
  document.body.replaceChildren();
}
