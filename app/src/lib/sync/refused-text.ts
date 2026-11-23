import type { OutboxItem } from "./outbox.ts";
import { copy } from "@/content/index.ts";

interface Fields {
  text?: unknown;
  path?: unknown;
  ref?: unknown;
  into?: unknown;
}

function noteName(path: string): string {
  const slug = path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/, "");
  const words = slug.replace(/-/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function asText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export function refusedLine(item: OutboxItem): { title: string; sub: string } {
  const fields = item.payload as Fields;
  const word = copy.sync.kindWord[item.kind] ?? copy.sync.kindWordOther;
  const [refPath, refText] = asText(fields.ref)?.split("::") ?? [];
  const path = asText(fields.path) ?? refPath ?? asText(fields.into);
  const text = asText(fields.text) ?? refText;
  const name = path ? noteName(path) : undefined;
  if (text) return { title: text, sub: name ? `${word} · ${name}` : word };
  return { title: name ?? word, sub: word };
}
