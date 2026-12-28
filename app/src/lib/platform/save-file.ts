import { base64ToBytes } from "./base64.ts";

const RELEASE_MS = 60_000;

export function saveFile({ name, type, file }: { name: string; type: string; file: string }) {
  const url = URL.createObjectURL(new Blob([base64ToBytes(file)], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), RELEASE_MS);
}
