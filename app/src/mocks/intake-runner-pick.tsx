import { useEffect, useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import { Banner } from "@/components/banner/banner.tsx";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";
import {
  CLAUDE,
  MODELS,
  RUNNER_WORDS,
  type Runner,
  type RunnerScene,
} from "./intake-runner-data.ts";

const LOOK_MS = 1200;

function RunnerRow({
  runner,
  picked,
  onPick,
}: {
  runner: Runner;
  picked: Runner | null;
  onPick: (runner: Runner) => void;
}) {
  const on = picked?.id === runner.id;
  return (
    <ListRow
      title={runner.name}
      sub={runner.from}
      end={on && <CheckIcon aria-label={copy.sort.picked(runner.name)} />}
      onClick={() => onPick(runner)}
    />
  );
}

function NoModel({ onLook }: { onLook: () => void }) {
  return (
    <List label={RUNNER_WORDS.models}>
      <ListRow
        title={RUNNER_WORDS.none}
        sub={RUNNER_WORDS.noneHint}
        end={
          <Button type="button" variant="outlined" size="sm" onClick={onLook}>
            {RUNNER_WORDS.lookAgain}
          </Button>
        }
      />
      <ListRow
        title={RUNNER_WORDS.example}
        chevron
        onClick={() =>
          void confirmSheet(RUNNER_WORDS.exampleTitle, RUNNER_WORDS.exampleBody, [
            { id: "close", label: copy.common.close },
          ])
        }
      />
    </List>
  );
}

export interface IntakeRunnerPickProps {
  scene: RunnerScene;
  current: Runner | null;
  onClose?: () => void;
  onUse: (runner: Runner) => void;
}

export function IntakeRunnerPick({ scene, current, onClose, onUse }: IntakeRunnerPickProps) {
  const [looking, setLooking] = useState(true);
  const [picked, setPicked] = useState(current);
  const [checking, setChecking] = useState(false);
  const [stopped, setStopped] = useState<Runner | null>(null);

  useEffect(() => {
    if (!looking) return;
    const timer = setTimeout(() => setLooking(false), LOOK_MS);
    return () => clearTimeout(timer);
  }, [looking]);

  useEffect(() => {
    if (!checking || !picked) return;
    const timer = setTimeout(() => {
      setChecking(false);
      if (scene === "stopped") setStopped(picked);
      else onUse(picked);
    }, LOOK_MS);
    return () => clearTimeout(timer);
  }, [checking, picked, scene, onUse]);

  function pick(runner: Runner) {
    setPicked(runner);
    setChecking(false);
    setStopped(null);
  }

  function onNext() {
    if (!picked) return;
    setStopped(null);
    if (picked.id === CLAUDE.id) onUse(picked);
    else setChecking(true);
  }

  return (
    <WizardStep
      title={RUNNER_WORDS.title}
      step={0}
      count={1}
      stepLabel=""
      question={RUNNER_WORDS.question}
      hint={RUNNER_WORDS.hint}
      backLabel={copy.common.back}
      onClose={onClose}
      nextLabel={picked ? RUNNER_WORDS.confirm(picked.name) : RUNNER_WORDS.pick}
      nextDisabled={!picked}
      nextBusy={checking}
      onNext={onNext}
    >
      <SectionHeader title={RUNNER_WORDS.models} as="h3" />
      <div aria-live="polite">
        {looking && (
          <List>
            <ListRow title={RUNNER_WORDS.looking} busy />
          </List>
        )}
        {!looking && scene === "none" && <NoModel onLook={() => setLooking(true)} />}
        {!looking && scene !== "none" && (
          <List label={RUNNER_WORDS.models}>
            {MODELS.map((model) => (
              <RunnerRow key={model.id} runner={model} picked={picked} onPick={pick} />
            ))}
          </List>
        )}
      </div>
      <SectionHeader title={RUNNER_WORDS.apps} as="h3" />
      <List label={RUNNER_WORDS.apps}>
        <RunnerRow runner={CLAUDE} picked={picked} onPick={pick} />
      </List>
      {stopped && <Banner tone="alert" message={RUNNER_WORDS.stopped(stopped)} />}
    </WizardStep>
  );
}
