import { useState, type ReactNode } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { IntakeAnswer } from "@/screens/intake/intake-answer.tsx";
import intake from "@/screens/intake/intake.module.css";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { copy } from "@/content/index.ts";
import {
  INTAKE_SAMPLES,
  INTAKE_WORDS,
  nextStage,
  type IntakeScenario,
  type TrackSample,
} from "./intake-track-data.ts";
import { TrackStages } from "./intake-track-stages.tsx";
import styles from "./intake-track-mock.module.css";

export function IntakeLoad({
  scenario,
  children,
}: {
  scenario: IntakeScenario;
  children: (sample: TrackSample) => ReactNode;
}) {
  const [failed, setFailed] = useState(true);
  if (scenario === "loading")
    return (
      <IntakeFrame>
        <EmptyState kind="loading" what={copy.intake.what} />
      </IntakeFrame>
    );
  if (scenario === "offline")
    return (
      <IntakeFrame>
        <EmptyState
          kind="offline"
          title={copy.intake.offlineTitle}
          body={copy.intake.offlineBody}
        />
      </IntakeFrame>
    );
  if (scenario === "error" && failed)
    return (
      <IntakeFrame>
        <EmptyState kind="error" what={copy.intake.what} onRetry={() => setFailed(false)} />
      </IntakeFrame>
    );
  return children(INTAKE_SAMPLES[scenario === "error" ? "work" : scenario]);
}

function IntakeFrame({ children, onBack }: { children: ReactNode; onBack?: () => void }) {
  return (
    <>
      <PageHeader title={copy.nav.intake} onBack={onBack ?? (() => {})} />
      {children}
    </>
  );
}

export function IntakeQuestionFirst({ sample }: { sample: TrackSample }) {
  const [open, setOpen] = useState(false);
  const { track, other, tracksDone } = sample;
  const next = nextStage(sample);
  const title = INTAKE_WORDS.tracks[track];
  return (
    <IntakeFrame>
      <List label={INTAKE_WORDS.stages}>
        {tracksDone.includes(other.track) && next && (
          <ListRow
            title={INTAKE_WORDS.tracks[other.track]}
            sub={INTAKE_WORDS.trackDone}
            end={<Icon icon={CheckIcon} />}
          />
        )}
        <ListRow
          title={title}
          sub={next ? INTAKE_WORDS.nextStage(next.name) : INTAKE_WORDS.trackDone}
          chevron
          onClick={() => setOpen(true)}
        />
      </List>
      <Questions questions={sample.questions} />
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title={title}
        header={<SheetHead title={title} />}
        closeLabel={copy.common.close}
      >
        <TrackStages sample={sample} variant="ghost" />
      </Sheet>
    </IntakeFrame>
  );
}

export function IntakeStagesFirst({ sample }: { sample: TrackSample }) {
  const [answering, setAnswering] = useState(false);
  const wide = useShellLayout() === "wide";
  const count = sample.questions.length;
  const stages = (
    <>
      <SectionHeader title={INTAKE_WORDS.tracks[sample.track]} />
      <TrackStages sample={sample} variant="outlined" />
    </>
  );
  if (wide)
    return (
      <IntakeFrame>
        <div className={styles.columns}>
          <div className={styles.column}>{stages}</div>
          <div className={styles.column}>
            <Questions questions={sample.questions} />
          </div>
        </div>
      </IntakeFrame>
    );
  if (answering)
    return (
      <IntakeFrame onBack={() => setAnswering(false)}>
        <Questions questions={sample.questions} />
      </IntakeFrame>
    );
  return (
    <IntakeFrame>
      {stages}
      <div className={styles.bottom}>
        {count > 0 ? (
          <Button block onClick={() => setAnswering(true)}>
            {INTAKE_WORDS.answer(count)}
          </Button>
        ) : (
          <EmptyState size="sm" title={copy.intake.noneTitle} body={copy.intake.noneBody} />
        )}
      </div>
    </IntakeFrame>
  );
}

function Questions({ questions }: { questions: string[] }) {
  const [at, setAt] = useState(0);
  const [answer, setAnswer] = useState("");
  const question = questions[at];
  if (!question) return <EmptyState title={copy.intake.noneTitle} body={copy.intake.noneBody} />;

  function finish(words: string) {
    toast(words);
    setAnswer("");
    setAt(at + 1);
  }

  return (
    <>
      <Panel>
        <p className={intake.intakeQuestion}>{question}</p>
      </Panel>
      <IntakeAnswer
        answer={answer}
        doing={null}
        onChange={setAnswer}
        onLater={() => finish(copy.intake.laterDone)}
        onNext={() => finish(copy.toast.savedTo("people"))}
      />
    </>
  );
}
