import { FingerprintIcon, LockKeyIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { copy } from "@/content/index.ts";

export interface LockGateProps {
  title: string;
  body: string;
  waiting?: boolean;
  onFingerprint?: () => void;
  onPassword?: () => void;
  onOpen?: () => void;
}

export function LockGate(props: LockGateProps) {
  const { title, body, waiting = false, onFingerprint, onPassword, onOpen } = props;
  const words = copy.privacy.locked;
  return (
    <EmptyState
      illustration={<KindIcon name="note" icon={LockKeyIcon} size="xl" />}
      title={title}
      body={body}
      action={
        <>
          {onFingerprint && (
            <Button
              icon={FingerprintIcon}
              busy={waiting}
              busyLabel={copy.lock.fpWaiting}
              disabled={waiting}
              onClick={onFingerprint}
            >
              {copy.lock.useFingerprint}
            </Button>
          )}
          {onPassword && (
            <Button
              variant={onFingerprint ? "outlined" : "primary"}
              disabled={waiting}
              onClick={onPassword}
            >
              {words.usePassword}
            </Button>
          )}
          {onOpen && <Button onClick={onOpen}>{words.open}</Button>}
        </>
      }
    />
  );
}
