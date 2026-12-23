import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { NEW_VERSION } from "./update-data.ts";
import { UPDATE_WORDS as W } from "./update-words.ts";
import type { UpdateMockState } from "./use-update-mock.ts";

export function UpdateDeviceRow({ state }: { state: UpdateMockState }) {
  const appReady = state.view === "done" && state.appVersion !== NEW_VERSION;
  return (
    <ListRow
      title={W.app}
      sub={appReady ? W.appReady(NEW_VERSION) : W.version(state.appVersion)}
      end={
        state.view !== "offline" && (
          <Button
            variant={appReady ? "primary" : "outlined"}
            size="sm"
            icon={ArrowClockwiseIcon}
            busy={state.reloading}
            onClick={state.reload}
          >
            {W.reload}
          </Button>
        )
      }
    />
  );
}
