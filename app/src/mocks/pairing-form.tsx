import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { copy } from "@/content/index.ts";
import lock from "@/screens/lock/lock.module.css";
import { PairingTitle } from "./pairing-title.tsx";
import { LINK_WORDS, WRONG_PASSWORD } from "./pairing-words.ts";
import page from "./pairing-page.module.css";
import styles from "./pairing-form.module.css";

const ANSWER_MS = 900;

export interface PairingFormProps {
  suggested: string;
  onLinked: (name: string) => void;
}

export function PairingForm({ suggested, onLinked }: PairingFormProps) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [typed, setTyped] = useState(suggested);
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState(false);
  const name = typed.trim() || copy.settings.thisDevice;

  useEffect(() => () => clearTimeout(timer.current), []);

  function onPassword(next: string) {
    setPassword(next);
    setRefused(false);
  }

  function answer() {
    if (password !== WRONG_PASSWORD) return onLinked(name);
    setBusy(false);
    setRefused(true);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !password) return;
    setBusy(true);
    setRefused(false);
    timer.current = setTimeout(answer, ANSWER_MS);
  }

  return (
    <form className={page.step} noValidate onSubmit={onSubmit}>
      <PairingTitle>{LINK_WORDS.nameTitle}</PairingTitle>
      <p className={page.hint}>{LINK_WORDS.nameHint}</p>
      <TextField
        label={LINK_WORDS.name}
        autoCapitalize="words"
        enterKeyHint="next"
        value={typed}
        onChange={setTyped}
      />
      <div className={refused ? lock.shake : undefined}>
        <TextField
          label={LINK_WORDS.password}
          secret
          autoCapitalize="off"
          value={password}
          onChange={onPassword}
        />
      </div>
      {refused && (
        <p className={styles.refused} role="alert">
          {LINK_WORDS.passwordWrong}
        </p>
      )}
      <div className={page.foot}>
        <Button
          type="submit"
          size="lg"
          block
          className={styles.finish}
          disabled={busy || !password}
        >
          {busy ? LINK_WORDS.finishing : LINK_WORDS.finish(name)}
        </Button>
      </div>
    </form>
  );
}
