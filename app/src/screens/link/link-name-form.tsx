import { useState, type FormEvent } from "react";
import { Button } from "@/components/button/button.tsx";
import shaking from "@/components/field/shake.module.css";
import { TextField } from "@/components/field/text-field.tsx";
import { copy } from "@/content/index.ts";
import type { LinkFailure } from "@/lib/flows/link/link-flow.ts";
import page from "./link-page.module.css";

export interface LinkNameFormProps {
  suggested: string;
  onLink: (name: string, password: string) => Promise<LinkFailure | null>;
}

export function LinkNameForm({ suggested, onLink }: LinkNameFormProps) {
  const [typed, setTyped] = useState(suggested);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [failure, setFailure] = useState<LinkFailure | null>(null);
  const name = typed.trim() || copy.settings.thisDevice;

  function onPassword(next: string) {
    setPassword(next);
    setFailure(null);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setFailure(null);
    try {
      setFailure(await onLink(name, password));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className={page.fields} noValidate onSubmit={(event) => void onSubmit(event)}>
      <TextField
        label={copy.pairing.name}
        autoCapitalize="words"
        enterKeyHint="next"
        value={typed}
        onChange={setTyped}
      />
      <div className={failure?.wrong ? shaking.shake : undefined}>
        <TextField
          label={copy.pairing.password}
          secret
          autoCapitalize="off"
          value={password}
          onChange={onPassword}
        />
      </div>
      {failure && (
        <p className={page.refused} role="alert">
          {failure.message}
        </p>
      )}
      <Button type="submit" block className={page.finish} disabled={busy || !password}>
        {busy ? copy.pairing.finishing : copy.pairing.finish(name)}
      </Button>
    </form>
  );
}
