import { useEffect } from "react";
import { Button } from "@/components/button/button.tsx";
import { clearToasts, toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { LayoutBuilder } from "./layout-builder.tsx";
import { LAYOUT_WORDS } from "./layout-data.ts";
import { LayoutScenario } from "./layout-scenario.tsx";

const STAYS_MS = 600_000;

function showToast() {
  clearToasts();
  toast(copy.sort.addedTo(copy.sort.people), {
    ms: STAYS_MS,
    action: { label: copy.common.undo, onClick: () => {} },
  });
}

export function LayoutToast() {
  useEffect(() => {
    showToast();
    return clearToasts;
  }, []);
  return (
    <LayoutScenario
      option="m1"
      tools={
        <Button variant="outlined" size="sm" onClick={showToast}>
          {LAYOUT_WORDS.again}
        </Button>
      }
    >
      <LayoutBuilder onNext={showToast} />
      <Toasts />
    </LayoutScenario>
  );
}
