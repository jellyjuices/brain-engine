import { useSyncExternalStore } from "react";
import { copy } from "@/content/index.ts";
import { finishLink } from "@/lib/flows/link/link-flow.ts";
import { linkStep, setLinkStep, subscribeLink } from "@/lib/lock/link-state.ts";
import { thisDevice } from "@/lib/platform/this-device.ts";
import { LinkCodePage } from "./link-code-page.tsx";
import { LinkDonePage } from "./link-done-page.tsx";
import { LinkNameForm } from "./link-name-form.tsx";
import { LinkPage } from "./link-page.tsx";
import { LinkProblemPage } from "./link-problem-page.tsx";
import { LinkWaitingPage } from "./link-waiting-page.tsx";
import styles from "./link-screen.module.css";

export function LinkScreen() {
  const step = useSyncExternalStore(subscribeLink, linkStep);
  if (!step || step.at === "asking") return null;
  return (
    <div className={styles.cover}>
      {step.at === "code" && <LinkCodePage arrived={step.code} />}
      {step.at === "waiting" && <LinkWaitingPage symbols={step.symbols} />}
      {(step.at === "refused" || step.at === "timedOut") && (
        <LinkProblemPage problem={step.at} onRetry={() => setLinkStep({ at: "code" })} />
      )}
      {step.at === "name" && (
        <LinkPage view={step.at} title={copy.pairing.nameTitle}>
          <LinkNameForm suggested={thisDevice().name} onLink={finishLink} />
        </LinkPage>
      )}
      {step.at === "done" && <LinkDonePage name={step.name} />}
    </div>
  );
}
