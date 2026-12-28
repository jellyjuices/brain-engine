import { SparkleIcon } from "@phosphor-icons/react";
import { AskAnswer } from "@/components/ask-answer/ask-answer.tsx";
import { useAnswer } from "@/components/ask-answer/use-answer.ts";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";
import { useHelperState } from "@/hooks/use-helper-state.ts";
import { startChangesAnswer } from "@/lib/sync/ask-api.ts";
import styles from "./timeline-answer.module.css";

export function TimelineAnswer({ path }: { path: string }) {
  const helper = useHelperState();
  const { view, run, retry } = useAnswer();

  if (view.state !== "idle") return <AskAnswer view={view} onRetry={() => void retry()} />;
  if (helper !== "on") return null;
  return (
    <div className={styles.start}>
      <Button
        variant="outlined"
        size="sm"
        icon={SparkleIcon}
        onClick={() => void run(() => startChangesAnswer(path))}
      >
        {copy.ask.getAnswer}
      </Button>
    </div>
  );
}
