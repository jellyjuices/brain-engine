import { DEFAULT_ROUTE, go, routeSnapshot } from "@/lib/platform/router.ts";
import { onHomeServer } from "@/lib/platform/this-device.ts";
import { fetchSetupChoice } from "@/lib/sync/setup-api.ts";

function atHome(): boolean {
  const { name, rest } = routeSnapshot();
  return name === DEFAULT_ROUTE && !rest;
}

export async function openSetupFirst(): Promise<void> {
  if (!onHomeServer() || !atHome()) return;
  const choice = await fetchSetupChoice();
  if (choice.kind === "ready" && choice.data.state === "open" && atHome()) go("/setup", true);
}
