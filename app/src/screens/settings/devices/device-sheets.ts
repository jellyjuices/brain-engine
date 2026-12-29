import { oneFieldSheet, type FieldHelp } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { copy } from "@/content/index.ts";
import type { LinkedDevice } from "@/lib/sync/devices-api.ts";

const MAX_NAME_LETTERS = 60;

function nameHelp(typed: string): FieldHelp | undefined {
  const letters = [...new Intl.Segmenter().segment(typed)].length;
  if (letters <= MAX_NAME_LETTERS) return undefined;
  return { text: copy.pairing.nameTooLong, tone: "alert", refuses: true };
}

export function askNewName(name: string): Promise<string | null> {
  const words = {
    title: copy.devices.rename(name),
    label: copy.devices.nameLabel,
    button: copy.devices.renameYes,
    help: nameHelp,
  };
  return oneFieldSheet(words, name);
}

function deleteWords({ name, current }: LinkedDevice, unsent: number): string {
  if (!current) return copy.devices.deleteOther(name);
  return unsent === 0 ? copy.devices.deleteThis : copy.devices.deleteSyncing(unsent);
}

export async function askToDelete(device: LinkedDevice, unsent: number): Promise<boolean> {
  const { name } = device;
  const answer = await confirmSheet(copy.devices.deleteAsk(name), deleteWords(device, unsent), [
    { id: "keep", label: copy.common.cancel, variant: "outlined" },
    { id: "delete", label: copy.devices.delete(name), variant: "danger" },
  ]);
  return answer === "delete";
}
