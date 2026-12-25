import { ChatCircleDotsIcon, CheckIcon, HouseLineIcon } from "@phosphor-icons/react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { GoOnlineProblem } from "./go-online-problem.tsx";
import { MODELS, RUNNER_WORDS as WORDS } from "./intake-runner-data.ts";
import type { ModelSearch } from "./intake-runner-search.ts";
import { OnboardingStep, type OnboardingStepProps } from "./onboarding-step.tsx";

export interface IntakeRunnerPickProps {
  search: ModelSearch;
  ways: Pick<OnboardingStepProps, "onClose" | "onSkip">;
  onApps: () => void;
  onSetUp: () => void;
}

function FoundStep({ search, ways, onApps }: IntakeRunnerPickProps) {
  const { model, status, pick, check } = search;
  return (
    <OnboardingStep
      {...ways}
      question={WORDS.question}
      hint={WORDS.found}
      skipLabel={WORDS.skip}
      nextLabel={WORDS.confirm(model.name)}
      nextBusy={status === "checking"}
      nextBusyLabel={WORDS.checking(model.name)}
      onNext={check}
    >
      <SectionHeader size="sm" title={WORDS.models} as="h3" />
      <List label={WORDS.models}>
        {MODELS.map((other) => (
          <ListRow
            key={other.name}
            title={other.name}
            sub={other.from}
            end={
              other.name === model.name && <CheckIcon aria-label={copy.sort.picked(other.name)} />
            }
            onClick={() => pick(other)}
          />
        ))}
      </List>
      <SectionHeader size="sm" title={WORDS.apps} as="h3" />
      <List label={WORDS.apps}>
        <ListRow title={WORDS.useApp} sub={WORDS.useAppHint} chevron onClick={onApps} />
      </List>
    </OnboardingStep>
  );
}

function NoneStep({ ways, onApps, onSetUp }: IntakeRunnerPickProps) {
  return (
    <OnboardingStep {...ways} question={WORDS.none} hint={WORDS.noneHint} skipLabel={WORDS.skip}>
      <List label={WORDS.ways}>
        <ListRow
          icon={ChatCircleDotsIcon}
          title={WORDS.app}
          sub={WORDS.appHint}
          chevron
          onClick={onApps}
        />
        <ListRow
          icon={HouseLineIcon}
          title={WORDS.local}
          sub={WORDS.localHint}
          chevron
          onClick={onSetUp}
        />
      </List>
    </OnboardingStep>
  );
}

function StoppedStep({ search, ways, onApps }: IntakeRunnerPickProps) {
  const { model, pick, check } = search;
  return (
    <OnboardingStep
      {...ways}
      question={WORDS.stopped(model.name)}
      skipLabel={WORDS.skip}
      nextLabel={WORDS.checkAgain}
      onNext={check}
    >
      <GoOnlineProblem
        what={WORDS.stoppedWhat(model)}
        safe={WORDS.stoppedSafe}
        next={WORDS.stoppedNext(model)}
      />
      <List label={WORDS.ways}>
        <ListRow title={WORDS.otherModel} chevron onClick={() => pick(MODELS[1]!)} />
        <ListRow title={WORDS.useApp} chevron onClick={onApps} />
      </List>
    </OnboardingStep>
  );
}

export function IntakeRunnerPick(props: IntakeRunnerPickProps) {
  switch (props.search.status) {
    case "looking":
      return (
        <OnboardingStep {...props.ways} question={WORDS.looking} skipLabel={WORDS.skip}>
          <List>
            <ListRow title={WORDS.models} busy />
          </List>
        </OnboardingStep>
      );
    case "none":
      return <NoneStep {...props} />;
    case "stopped":
      return <StoppedStep {...props} />;
    default:
      return <FoundStep {...props} />;
  }
}
