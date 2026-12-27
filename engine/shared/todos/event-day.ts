const CLOSED = ["done", "cancelled"];

export function eventDayOf(type: unknown, meta: Record<string, unknown>): string | undefined {
  if (type !== "Event" || CLOSED.includes(String(meta.status))) return undefined;
  return String(meta.date ?? "").slice(0, 10) || undefined;
}
