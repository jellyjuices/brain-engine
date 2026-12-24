import { useRef, useState, type FormEvent } from "react";
import { Banner } from "@/components/banner/banner.tsx";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { copy } from "@/content/index.ts";
import lock from "@/screens/lock/lock.module.css";
import { asCode, PAIR_WORDS, WAITING_ADDS, WORKING_CODE, type PairScene } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

const TRIES = 5;
const WAIT_MINUTES = 15;
const ANSWER_MS = 700;

const HINTS: Partial<Record<PairScene, string>> = {
  qr: PAIR_WORDS.fromQr,
  deleted: PAIR_WORDS.deleted,
};

function askToDelete(): Promise<string | null> {
  return confirmSheet(PAIR_WORDS.askTitle(WAITING_ADDS), PAIR_WORDS.askBody, [
    { id: "no", label: PAIR_WORDS.askNo, variant: "outlined" },
    { id: "pair", label: PAIR_WORDS.askYes(WAITING_ADDS), variant: "danger" },
  ]);
}

export function PairingForm({
  scene,
  onPaired,
}: {
  scene: PairScene;
  onPaired: (name: string) => void;
}) {
  const panel = useRef<HTMLFormElement>(null);
  const [code, setCode] = useState(scene === "qr" ? WORKING_CODE : "");
  const [name, setName] = useState("iPhone");
  const [tries, setTries] = useState(scene === "tooMany" ? TRIES : 0);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function refuse(text: string) {
    setMessage(text);
    panel.current?.classList.remove(lock.shake!);
    void panel.current?.offsetWidth;
    panel.current?.classList.add(lock.shake!);
  }

  function answer() {
    setBusy(false);
    if (scene === "offline") return setMessage(PAIR_WORDS.offline);
    if (tries >= TRIES) return setMessage(copy.lock.tooManyMany(WAIT_MINUTES));
    if (code === WORKING_CODE) return onPaired(name.trim() || copy.settings.thisDevice);
    setTries(tries + 1);
    refuse(PAIR_WORDS.bad);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy || !code) return;
    if (scene === "waiting" && (await askToDelete()) !== "pair") return;
    setMessage("");
    setBusy(true);
    setTimeout(answer, ANSWER_MS);
  }

  return (
    <form
      ref={panel}
      className={lock.lockPanel}
      noValidate
      onSubmit={(event) => void onSubmit(event)}
    >
      <div className={styles.intro}>
        <h1 className={lock.wordmark}>brain</h1>
        <h2 className={styles.heading}>{PAIR_WORDS.title}</h2>
        <p className={styles.hint}>{HINTS[scene] ?? PAIR_WORDS.hint}</p>
      </div>
      {scene === "waiting" && <Banner tone="alert" message={PAIR_WORDS.waiting(WAITING_ADDS)} />}
      <TextField
        label={PAIR_WORDS.code}
        placeholder={PAIR_WORDS.codePlaceholder}
        autoCapitalize="off"
        enterKeyHint="next"
        value={code}
        onChange={(typed) => setCode(asCode(typed))}
      />
      <TextField label={PAIR_WORDS.name} autoCapitalize="words" value={name} onChange={setName} />
      <p className={lock.lockError} role="alert">
        {message}
      </p>
      <Button type="submit" block disabled={busy || !code}>
        {busy ? PAIR_WORDS.pairing : PAIR_WORDS.pair}
      </Button>
    </form>
  );
}
