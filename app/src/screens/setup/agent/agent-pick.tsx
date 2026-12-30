import { ChatCircleDotsIcon, HouseLineIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { isSameModel } from "@/lib/sync/agent-api.ts";
import { SetupLoadState } from "../setup-load-state.tsx";
import { SetupProblem } from "../setup-problem.tsx";
import { SetupStep } from "../setup-step.tsx";
import { AgentFound, type AgentFoundProps } from "./agent-found.tsx";

const words = copy.setup.agent;

export interface AgentPickProps extends AgentFoundProps {
  isLinked: boolean;
  onSetUp: () => void;
}

function NoneStep({ ways, onApps, onSetUp }: AgentPickProps) {
  return (
    <SetupStep {...ways} question={words.none} hint={words.noneHint}>
      <List label={words.ways}>
        <ListRow
          icon={ChatCircleDotsIcon}
          title={words.useApp}
          sub={words.appHint}
          chevron
          onClick={onApps}
        />
        <ListRow
          icon={HouseLineIcon}
          title={words.local}
          sub={words.localHint}
          chevron
          onClick={onSetUp}
        />
      </List>
    </SetupStep>
  );
}

function StoppedStep({ search, isLinked, ways, onApps }: AgentPickProps) {
  const { models, model, pick, check } = search;
  const another = models.find((found) => !isSameModel(found, model));
  return (
    <SetupStep {...ways} question={words.stopped} nextLabel={words.checkAgain} onNext={check}>
      {model && (
        <SetupProblem
          what={words.stoppedWhat(model.name, model.from)}
          safe={isLinked ? words.safeLinked : words.safe}
          next={words.stoppedNext(model.from)}
        />
      )}
      <List label={words.ways}>
        {another && <ListRow title={words.otherModel} chevron onClick={() => pick(another)} />}
        <ListRow title={words.useApp} chevron onClick={onApps} />
      </List>
    </SetupStep>
  );
}

export function AgentPick(props: AgentPickProps) {
  const { search, ways, onApps } = props;
  switch (search.status) {
    case "looking":
      return (
        <SetupStep {...ways} question={words.looking}>
          <List>
            <ListRow title={words.models} busy />
          </List>
        </SetupStep>
      );
    case "offline":
    case "error":
      return (
        <SetupStep {...ways} question={words.question}>
          <SetupLoadState kind={search.status} what={words.theModels} onRetry={search.look} />
        </SetupStep>
      );
    case "none":
      return <NoneStep {...props} />;
    case "stopped":
      return <StoppedStep {...props} />;
    default:
      return <AgentFound search={search} ways={ways} onApps={onApps} />;
  }
}
