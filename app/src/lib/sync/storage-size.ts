import { copy } from "@/content/index.ts";
import { STORAGE_PARTS, type Storage } from "./home-server-api.ts";

const MEGABYTE = 1_000_000;
const GIGABYTE = 1000 * MEGABYTE;
const WHOLE = new Intl.NumberFormat("en-CA", { maximumFractionDigits: 0 });
const TENTHS = new Intl.NumberFormat("en-CA", { maximumFractionDigits: 1 });

export function sizeText(bytes: number): string {
  if (bytes > 0 && bytes < MEGABYTE) return copy.settings.underOneMegabyte;
  if (bytes < GIGABYTE) return copy.settings.megabytes(WHOLE.format(bytes / MEGABYTE));
  return copy.settings.gigabytes(TENTHS.format(bytes / GIGABYTE));
}

export function storageTotal(storage: Storage): string {
  return sizeText(STORAGE_PARTS.reduce((sum, part) => sum + storage[part], 0));
}
