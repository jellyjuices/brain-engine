import styles from "./resource.module.css";
import { useEffect, useState } from "react";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { useGuarded } from "@/hooks/use-guarded.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { saveFile } from "@/flows/create-flow.ts";
import { dropHeldFile, heldFile } from "@/flows/pending-file.ts";
import { FILE_ASKS } from "@/lib/notes/file-results.ts";
import { toggled } from "@/lib/notes/toggled.ts";
import { back, go } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";

export function ResourceScreen() {
  const [held] = useState(heldFile);
  const [asks, setAsks] = useState<Set<string>>(() => new Set(["split"]));
  const { busy, run } = useGuarded();

  useEffect(() => {
    if (!held) go("/add", true);
  }, [held]);

  if (!held) return null;

  function add() {
    if (!held) return;
    void run(
      () =>
        saveFile(
          held,
          FILE_ASKS.filter((a) => asks.has(a)),
        ),
      { stayBusy: Boolean },
    );
  }

  return (
    <WizardStep
      title={copy.sort.resource}
      step={0}
      count={1}
      stepLabel={copy.sort.stepOf(1, 1)}
      question={copy.sort.resourceHow(held.title)}
      hint={copy.sort.resourceHint}
      backLabel={copy.common.back}
      nextLabel={copy.sort.addResource(held.title)}
      nextBusy={busy}
      onClose={() => {
        dropHeldFile();
        back();
      }}
      onNext={() => void add()}
    >
      <div className={styles.fill}>
        <List variant="ghost">
          {FILE_ASKS.map((id) => {
            const [title, sub] = copy.sort.ways[id];
            return (
              <ListRow
                key={id}
                checked={asks.has(id)}
                title={title}
                sub={sub}
                onClick={() => setAsks(toggled(asks, id))}
              />
            );
          })}
        </List>
        <p className={styles.helper}>{copy.sort.resourceKept}</p>
      </div>
    </WizardStep>
  );
}
