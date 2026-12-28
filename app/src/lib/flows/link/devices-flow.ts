import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { noteLinked } from "@/lib/lock/device-link.ts";
import { deleteDevice, renameDevice, type LinkedDevice } from "@/lib/sync/devices-api.ts";
import { nameProblem, showLinkPages } from "./link-flow.ts";

export async function renameLinked(id: string, name: string, retry: () => void): Promise<boolean> {
  const res = await renameDevice(id, name);
  if (res.ok) toast(copy.devices.renamed(name));
  else
    toast(nameProblem(res), {
      tone: "error",
      action: { label: copy.common.tryAgain, onClick: retry },
    });
  return res.ok;
}

export async function deleteLinked({ id, name, current }: LinkedDevice): Promise<boolean> {
  const res = await deleteDevice(id);
  const isGone = res.ok || (!res.offline && res.status === 404);
  if (!isGone) return false;
  if (current) {
    noteLinked();
    await showLinkPages();
  } else toast(copy.devices.deleted(name), { tone: "deleted" });
  return true;
}
