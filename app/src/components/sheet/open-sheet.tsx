import type { ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { openLayer, whenSettled } from "@/lib/platform/back-stack.ts";
import { copy } from "@/content/index.ts";
import { Sheet, type AwayBy } from "./sheet.tsx";

const LEAVE_MS = 160;

export type Finish<T> = (value: T | null) => void;

export function openSheet<T>(
  title: string,
  render: (finish: Finish<T>) => ReactNode,
  header?: ReactNode,
  onAway?: (finish: Finish<T>, by: AwayBy) => void,
): Promise<T | null> {
  return new Promise((resolve) => {
    const previous = document.activeElement as HTMLElement | null;
    const host = document.createElement("div");
    document.body.append(host);
    const root = createRoot(host);
    let closed = false;
    let release = openLayer(back, leave);

    function away(by: AwayBy) {
      if (onAway) onAway(finish, by);
      else finish(null);
      return closed;
    }

    function leave() {
      return away("back");
    }

    function back() {
      if (leave()) return;
      whenSettled(() => {
        if (!closed) release = openLayer(back, leave);
      });
    }

    function finish(value: T | null) {
      if (closed) return;
      closed = true;
      release();
      draw(true);
      setTimeout(() => {
        root.unmount();
        host.remove();
        previous?.focus?.();
      }, LEAVE_MS);
      resolve(value);
    }

    function draw(leaving: boolean) {
      root.render(
        <Sheet
          open={!leaving}
          onOpenChange={(open) => open || finish(null)}
          onAway={onAway && away}
          title={title}
          hideTitle
          header={header}
          closeLabel={copy.common.close}
        >
          {render(finish)}
        </Sheet>,
      );
    }

    draw(false);
  });
}
