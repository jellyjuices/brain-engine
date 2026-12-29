import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { clearToasts, toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { useRoute } from "@/hooks/use-route.ts";
import { openSetupFirst } from "@/lib/flows/setup/setup-flow.ts";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { autoFlush } from "@/lib/sync/outbox.ts";
import { onRefusal, wasTold } from "@/lib/sync/refusal-words.ts";
import { startSync, syncNow } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { HomeTip } from "./home-tip/home-tip.tsx";
import { ScreenHost } from "./screen-host.tsx";
import { ShellFrame } from "./shell-frame/shell-frame.tsx";
import { hasBottomBar } from "./tab-bar/tab-bar-screens.ts";
import { useShellLayout } from "./use-shell-layout.ts";
import { copy } from "@/content/index.ts";

registerWrites();

function App() {
  const barAtBottom = hasBottomBar(useRoute());
  const low = useShellLayout() !== "wide" && !barAtBottom;

  useEffect(() => {
    startRouter();
    void openSetupFirst();
    const stopRefusals = onRefusal((text) => toast(text, { tone: "error" }));
    const stopFlush = autoFlush((r) => {
      const untold = r.dropped.filter((id) => !wasTold(id));
      if (untold.length) toast(copy.toast.skipped, { tone: "error" });
      void syncNow({ full: r.dropped.length > 0 });
    });
    const stopSync = startSync();
    return () => {
      stopSync();
      stopFlush();
      stopRefusals();
      stopRouter();
      clearToasts();
    };
  }, []);

  return (
    <>
      <ShellFrame>
        <ScreenHost />
      </ShellFrame>
      <HomeTip />
      <Toasts low={low} />
    </>
  );
}

export function mountApp(host: HTMLElement): () => void {
  const root = createRoot(host);
  root.render(<App />);
  return () => {
    root.unmount();
    host.replaceChildren();
  };
}
