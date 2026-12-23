import { Button } from "@/components/button/button.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { UPDATE_WORDS as W } from "./update-words.ts";
import type { UpdateMockState } from "./use-update-mock.ts";

function checkedText({ checking, checkedAt, view }: UpdateMockState): string {
  if (checking) return W.checking;
  if (view === "noInternet") return W.noInternet(checkedAt);
  if (view === "ready") return W.checked(checkedAt);
  return W.upToDate(checkedAt);
}

export function UpdateVersionRow({ state }: { state: UpdateMockState }) {
  return (
    <ListRow
      title={W.version(state.version)}
      sub={checkedText(state)}
      end={
        <Button variant="outlined" size="sm" busy={state.checking} onClick={state.check}>
          {W.checkNow}
        </Button>
      }
    />
  );
}
