import { CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { CopyRow } from "./copy-row.tsx";
import { RUN_REASON, RUN_STEPS, type OnlineScenario } from "./online-data.ts";
import { PairCode } from "./pair-code.tsx";
import { StepRows } from "./step-rows.tsx";
import type { Online } from "./use-online.ts";
import styles from "./setup-mock.module.css";

const SIGN_IN_WORDS = {
  idle: "Cloudflare opens in your browser. Come back here after you sign in.",
  waiting: "Finish the sign-in in the browser tab that opened.",
  failed: "The sign-in did not finish. Try again.",
};

function SignInBody({ online }: { online: Online }) {
  if (online.signIn === "done")
    return (
      <List>
        <ListRow title="Signed in" sub="sam@example.com" end={<Icon icon={CheckIcon} />} />
      </List>
    );
  return (
    <p role="status" className={online.signIn === "failed" ? styles.error : styles.note}>
      {SIGN_IN_WORDS[online.signIn]}
    </p>
  );
}

function AddressBody({ online }: { online: Online }) {
  const { domain, name, taken, address, password } = online;
  return (
    <>
      {domain === null ? (
        <TextField
          label="Name in your address"
          value={name}
          autoCapitalize="off"
          enterKeyHint="next"
          onChange={(next) => online.setName(next.toLowerCase().replace(/[^a-z0-9-]/g, ""))}
        />
      ) : (
        <TextField
          label="Address on your domain"
          value={domain}
          placeholder="brain.example.com"
          autoCapitalize="off"
          enterKeyHint="next"
          onChange={online.setDomain}
        />
      )}
      <p role="status" className={taken ? styles.error : styles.note}>
        {taken ? "That name is taken. Pick another." : `Your address: ${address}`}
      </p>
      <Button variant="ghost" onClick={() => online.setDomain(domain === null ? "" : null)}>
        {domain === null ? "I have my own domain" : "Use a free address"}
      </Button>
      <TextField
        label="App password"
        value={password}
        autoCapitalize="off"
        onChange={online.setPassword}
      />
    </>
  );
}

function AiAppBody({ online }: { online: Online }) {
  return (
    <>
      <List>
        <CopyRow title="Address" value={`https://${online.address}/mcp`} />
        <CopyRow title="Token" value="sample-token-7f3a9c" />
      </List>
      <p className={styles.note}>
        The token shows only once. Paste both where your AI app adds a connector.
      </p>
    </>
  );
}

export function OnlineStepBody({
  step,
  online,
  scenario,
}: {
  step: number;
  online: Online;
  scenario: OnlineScenario;
}) {
  if (step === 0) return <SignInBody online={online} />;
  if (step === 1) return <AddressBody online={online} />;
  if (step === 2)
    return <StepRows label="Steps" steps={RUN_STEPS} run={online.run} reason={RUN_REASON} />;
  if (step === 3)
    return (
      <PairCode address={online.address} start={scenario === "codeEnded" ? "ended" : "ready"} />
    );
  return <AiAppBody online={online} />;
}
