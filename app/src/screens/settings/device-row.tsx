import { ArrowClockwiseIcon } from "@/components/icons/phosphor/index.ts";
import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import type { UpdateRead } from "@/lib/sync/update-api.ts";
import { newApp } from "@/lib/sync/update-view.ts";

async function reloadApp() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    await reg?.update();
  } catch {}
  location.reload();
}

export function DeviceRow({ loaded }: { loaded: Loaded<UpdateRead> }) {
  const [reloading, setReloading] = useState(false);
  const ready = loaded.kind === "ready" ? newApp(loaded.data.status, __APP_VERSION__) : undefined;

  function reload() {
    setReloading(true);
    void reloadApp();
  }

  return (
    <ListRow
      title={copy.settings.app}
      sub={ready ? copy.settings.appReady(ready) : copy.settings.version(__APP_VERSION__)}
      end={
        loaded.kind !== "offline" && (
          <Button
            variant={ready ? "primary" : "outlined"}
            size="sm"
            icon={ArrowClockwiseIcon}
            busy={reloading}
            onClick={reload}
          >
            {copy.settings.reload}
          </Button>
        )
      }
    />
  );
}
