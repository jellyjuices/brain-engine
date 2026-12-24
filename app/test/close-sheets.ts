import { closeAllLayers, resetLayers } from "@/lib/platform/back-stack.ts";

const LEAVE_MS = 200;

const pause = () => new Promise((resolve) => setTimeout(resolve, LEAVE_MS));

export async function closeSheets(): Promise<void> {
  const isOpen = document.querySelector("[role=dialog]") !== null;
  closeAllLayers();
  if (isOpen) await pause();
  for (let tries = 0; tries < 3 && document.querySelector("[role=dialog]"); tries++) {
    const escape = new KeyboardEvent("keydown", { key: "Escape", bubbles: true });
    document.querySelector("[role=dialog]")?.dispatchEvent(escape);
    await pause();
  }
  resetLayers();
  document.body.replaceChildren();
}
