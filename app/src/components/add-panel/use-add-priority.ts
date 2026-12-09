import { useState } from "react";
import type { PriorityPick } from "@/lib/notes/priority.ts";

export function useAddPriority(onOpen: () => void) {
  const [value, setValue] = useState<PriorityPick>("normal");
  const [open, setOpen] = useState(false);

  function toggle() {
    if (!open) onOpen();
    setOpen(!open);
  }

  function pick(next: PriorityPick) {
    setValue(next);
    setOpen(false);
  }

  function closeBefore(action: () => void) {
    return () => {
      setOpen(false);
      action();
    };
  }

  return {
    value,
    open,
    toggle,
    pick,
    clear: () => setValue("normal"),
    close: () => setOpen(false),
    closeBefore,
  };
}
