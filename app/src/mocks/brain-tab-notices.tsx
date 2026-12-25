import { ArrowClockwiseIcon, GearIcon, PlusIcon, WifiHighIcon } from "@phosphor-icons/react";
import { Button, type ButtonVariant } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { ErrorIllustration } from "@/components/illustration/error-illustration.tsx";
import { OfflineIllustration } from "@/components/illustration/offline-illustration.tsx";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { STATE_WORDS } from "./brain-tab-states-data.ts";

async function addTodo() {
  if (await oneFieldSheet(STATE_WORDS.addSheet)) toast(STATE_WORDS.added, { tone: "offline" });
}

function AddTodoButton({ variant }: { variant: ButtonVariant }) {
  return (
    <Button variant={variant} icon={PlusIcon} onClick={() => void addTodo()}>
      {STATE_WORDS.addTodo}
    </Button>
  );
}

export function OfflineNotice() {
  return (
    <EmptyState
      kind="offline"
      illustration={<OfflineIllustration />}
      {...STATE_WORDS.offline}
      action={<AddTodoButton variant="primary" />}
    />
  );
}

export function OfflineEmptyNotice({ onCheck }: { onCheck: () => void }) {
  const { title, body, check } = STATE_WORDS.offlineEmpty;
  return (
    <EmptyState
      kind="offline"
      illustration={<OfflineIllustration />}
      title={title}
      body={body}
      action={
        <>
          <Button icon={WifiHighIcon} onClick={onCheck}>
            {check}
          </Button>
          <AddTodoButton variant="outlined" />
        </>
      }
    />
  );
}

export function ErrorNotice({ again, onLoad }: { again: boolean; onLoad: () => void }) {
  return (
    <EmptyState
      kind="error"
      illustration={<ErrorIllustration />}
      {...(again ? STATE_WORDS.errorAgain : STATE_WORDS.error)}
      action={
        <>
          <Button icon={ArrowClockwiseIcon} onClick={onLoad}>
            {STATE_WORDS.loadAgain}
          </Button>
          {again && (
            <Button
              variant="outlined"
              icon={GearIcon}
              onClick={() => toast(STATE_WORDS.opensSettings)}
            >
              {STATE_WORDS.openSettings}
            </Button>
          )}
        </>
      }
    />
  );
}
