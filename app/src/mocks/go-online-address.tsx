import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { ONLINE_WORDS } from "./go-online-data.ts";
import { GoOnlinePassword } from "./go-online-password.tsx";
import { workersHost } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

export interface AddressAnswers {
  account: string;
  domain: string | null;
  password: string;
  again: string;
}

export function isAddressReady({ account, domain, password, again }: AddressAnswers): boolean {
  return !!account.trim() && domain?.trim() !== "" && !!password && password === again;
}

export function GoOnlineAddress({
  answers,
  onChange,
}: {
  answers: AddressAnswers;
  onChange: (change: Partial<AddressAnswers>) => void;
}) {
  const { account, domain, password, again } = answers;
  const words = ONLINE_WORDS.address;
  const differs = !!again && !password.startsWith(again);
  return (
    <>
      <TextField
        label={words.account}
        autoCapitalize="off"
        value={account}
        onChange={(next) => onChange({ account: next })}
      />
      <p className={styles.hint}>{words.preview(workersHost(account))}</p>
      {domain !== null && (
        <TextField
          label={words.domain}
          placeholder="brain.example.com"
          autoCapitalize="off"
          autoFocus
          value={domain}
          onChange={(next) => onChange({ domain: next })}
        />
      )}
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => onChange({ domain: domain === null ? "" : null })}
      >
        {domain === null ? words.haveDomain : words.noDomain}
      </Button>
      <GoOnlinePassword
        label={words.password}
        value={password}
        onChange={(next) => onChange({ password: next })}
      />
      <GoOnlinePassword
        label={words.again}
        value={again}
        onChange={(next) => onChange({ again: next })}
      />
      <p className={styles.error} role="alert">
        {differs && words.notSame}
      </p>
    </>
  );
}
