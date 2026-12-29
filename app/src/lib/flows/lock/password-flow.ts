import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import { isPassword } from "@/lib/lock/vault.ts";

export async function askPassword(title: string, isAgain = false): Promise<boolean> {
  const words = copy.privacy.locked;
  const typed = await oneFieldSheet({
    title,
    label: words.password,
    button: words.open,
    password: true,
    help: (text) =>
      isAgain && !text ? { text: copy.lock.wrong, tone: "alert" as const } : undefined,
  });
  if (typed === null) return false;
  return (await isPassword(typed)) || askPassword(title, true);
}
