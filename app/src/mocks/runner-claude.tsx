import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { CopyRow } from "./copy-row.tsx";
import { LOCAL_ADDRESS, START_LINE, TOKENS } from "./runner-data.ts";
import styles from "./setup-mock.module.css";

export function RunnerClaude({ tokenFails }: { tokenFails: boolean }) {
  const [failed, setFailed] = useState(tokenFails);
  const [turn, setTurn] = useState(0);

  async function newToken() {
    const choice = await confirmSheet(
      "Make a new token?",
      "The old token stops at once. Paste the new one in every AI app that uses your brain.",
      [
        { id: "make", label: "Make a new token" },
        { id: "keep", label: "Keep the old token", variant: "outlined" },
      ],
    );
    if (choice === "make") setTurn(turn + 1);
  }

  if (failed)
    return (
      <EmptyState
        kind="error"
        size="sm"
        title="Couldn't make the token"
        onRetry={() => setFailed(false)}
      />
    );
  return (
    <>
      <p className={styles.note}>
        1. In Claude&apos;s desktop app, add a connector and paste both. The token shows only once.
      </p>
      <List label="For Claude">
        <CopyRow key="address" title="Address" value={LOCAL_ADDRESS} />
        <CopyRow key={`token-${turn}`} title="Token" value={TOKENS[turn % TOKENS.length]!} />
      </List>
      <p className={styles.note}>2. Paste this line in a new chat.</p>
      <List label="Start line">
        <CopyRow title="Start the intake" value={START_LINE} />
      </List>
      <Button variant="ghost" onClick={() => void newToken()}>
        Make a new token
      </Button>
    </>
  );
}
