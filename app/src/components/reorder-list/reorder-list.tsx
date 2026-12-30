import clsx from "clsx";
import { DotsSixVerticalIcon } from "@/components/icons/phosphor/index.ts";
import type { ReactNode } from "react";
import { Icon } from "@/components/icon/icon.tsx";
import { useDragOrder } from "./use-drag-order.ts";
import styles from "./reorder-list.module.css";
import { copy } from "@/content/index.ts";

export interface ReorderListProps<T> {
  items: T[];
  keyOf: (item: T) => string;
  labelOf: (item: T) => string;
  className?: string;
  onReorder: (keys: string[]) => void;
  children: (item: T) => ReactNode;
}

export function ReorderList<T>(props: ReorderListProps<T>) {
  const { items, keyOf, labelOf, className, onReorder, children } = props;
  const byKey = new Map(items.map((item) => [keyOf(item), item]));
  const drag = useDragOrder([...byKey.keys()], onReorder);
  return (
    <div className={clsx(styles.reorderList, className)}>
      {drag.order.map((key) => {
        const item = byKey.get(key);
        if (!item) return null;
        return (
          <div
            key={key}
            ref={drag.ref(key)}
            className={clsx(styles.item, drag.dragging === key && styles.isDragging)}
          >
            {children(item)}
            {items.length > 1 && (
              <button
                type="button"
                className={styles.handle}
                aria-label={copy.common.move(labelOf(item))}
                {...drag.handle(key)}
              >
                <Icon icon={DotsSixVerticalIcon} />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
