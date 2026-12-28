import type { StoredNote } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { useOpenItem } from "@/shell/split/use-open-item.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";

const INBOX = "/inbox";

export function inboxHref(path: string): string {
  return `${INBOX}?${new URLSearchParams({ open: path })}`;
}

function pathOf(note: StoredNote): string {
  return note.path;
}

function pick(note: StoredNote): void {
  go(inboxHref(note.path));
}

export function useOpenCapture(captures: StoredNote[]) {
  const wanted = useRoute().params.get("open");
  const { split } = useDesktopLayout();
  const wide = useShellLayout() === "wide";
  const open = useOpenItem(captures, pathOf, wanted, "inbox");
  const picked = wanted !== null && (split || open?.path === wanted);

  function openNext() {
    if (!open) return;
    const next = captures[captures.indexOf(open) + 1] ?? captures.find((note) => note !== open);
    if (next) go(inboxHref(next.path), wanted !== null);
    else if (wanted !== null) go(INBOX, true);
  }

  const rowProps = split
    ? { openPath: open?.path, linked: true }
    : { onOpen: wide ? pick : undefined };
  return { open, picked, wide, openNext, rowProps };
}
