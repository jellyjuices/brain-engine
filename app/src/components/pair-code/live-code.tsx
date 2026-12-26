import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { ErrorIllustration } from "@/components/illustration/error-illustration.tsx";
import visually from "@/components/visually-hidden/visually-hidden.module.css";
import { copy } from "@/content/index.ts";
import { PairQr } from "./pair-qr.tsx";
import { PairTime } from "./pair-time.tsx";
import { usePairCode } from "./use-pair-code.ts";
import styles from "./pair-code.module.css";

function spelled(code: string): string {
  return [...code].join(" ");
}

function grouped(code: string): string {
  const half = Math.ceil(code.length / 2);
  return `${code.slice(0, half)} ${code.slice(half)}`;
}

export function LiveCode({ onRetry }: { onRetry: () => void }) {
  const state = usePairCode();

  if (state.kind === "failed") {
    return (
      <EmptyState
        kind="error"
        what={copy.devices.theCode}
        illustration={<ErrorIllustration />}
        onRetry={onRetry}
      />
    );
  }

  return (
    <div className={styles.code}>
      {state.kind === "loading" ? (
        <EmptyState kind="loading" what={copy.devices.theCode} />
      ) : (
        <>
          <p className={styles.words}>{copy.devices.scan}</p>
          <PairQr app={window.location.origin} code={state.code} />
          <p className={styles.words}>{copy.devices.typeAt(window.location.host)}</p>
          <p className={styles.letters} aria-hidden="true">
            {grouped(state.code)}
          </p>
          <p className={visually.hidden}>{copy.devices.letters(spelled(state.code))}</p>
          <PairTime left={state.left} total={state.total} />
        </>
      )}
      <p role="status" className={visually.hidden}>
        {state.kind === "ready" && state.renewed && copy.devices.newLetters(spelled(state.code))}
      </p>
    </div>
  );
}
