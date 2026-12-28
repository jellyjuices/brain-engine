import clsx from "clsx";
import type { ReactNode } from "react";
import { Button } from "@/components/button/button.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import lock from "@/screens/lock/lock.module.css";
import type { Pairing } from "./use-pairing.ts";
import styles from "./setup-mock.module.css";

export function PairPanel({
  pairing,
  heading,
  hint,
  action,
  onSubmit,
  children,
}: {
  pairing: Pairing;
  heading: string;
  hint: string;
  action: string;
  onSubmit: () => void;
  children: ReactNode;
}) {
  const { message, busy, blocked, paired, name } = pairing;
  if (paired)
    return (
      <div className={styles.pairScreen}>
        <div className={lock.lockPanel}>
          <p className={lock.wordmark}>brain</p>
          <h1 className={styles.heading}>This device is paired</h1>
          <p className={styles.note}>
            It shows as {name} in Settings. Unlock it with your app password.
          </p>
          <Button block onClick={() => toast("The unlock screen opens here")}>
            Go to unlock
          </Button>
        </div>
      </div>
    );
  return (
    <div className={styles.pairScreen}>
      <form
        className={lock.lockPanel}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <p className={lock.wordmark}>brain</p>
        <h1 className={styles.heading}>{heading}</h1>
        <p className={styles.note}>{hint}</p>
        {children}
        <p className={clsx(lock.lockError, message.info && lock.info)} role="alert">
          {message.text}
        </p>
        <Button type="submit" block disabled={blocked} busy={busy}>
          {busy ? "Pairing" : action}
        </Button>
      </form>
    </div>
  );
}
