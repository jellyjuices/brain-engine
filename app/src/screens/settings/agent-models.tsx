import { CheckIcon } from "@/components/icons/phosphor/index.ts";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { copy } from "@/content/index.ts";
import { useLoaded } from "@/hooks/use-loaded.ts";
import { fetchModels, isSameModel, type AgentView } from "@/lib/sync/agent-api.ts";
import type { AgentPick } from "./use-agent-pick.ts";

const words = copy.setup.agent;
const PICKED = <CheckIcon aria-label={copy.common.current} />;

export interface AgentModelsProps {
  agent: AgentView;
  choice: AgentPick;
}

export function AgentModels({ agent, choice }: AgentModelsProps) {
  const { loaded, retry } = useLoaded(fetchModels, "models");
  const { checking, pick } = choice;

  if (loaded.kind === "loading")
    return (
      <List label={words.models}>
        <ListRow title={words.looking} busy />
      </List>
    );
  if (loaded.kind !== "ready")
    return <EmptyState kind="error" size="sm" what={words.theModels} onRetry={retry} />;

  const models = loaded.data;
  const current = agent.kind === "local" ? agent.name : undefined;
  const isGone = !!current && !models.some(({ name }) => name === current);
  return (
    <List label={words.models}>
      {isGone && <ListRow title={current} sub={words.noAnswerNow} end={PICKED} />}
      {models.map((model) => {
        const busy = isSameModel(model, checking);
        return (
          <ListRow
            key={`${model.url} ${model.name}`}
            title={model.name}
            sub={busy ? words.checking(model.name) : words.localPrivacy(model.from)}
            busy={busy}
            end={!busy && model.name === current && PICKED}
            onClick={() => pick(model)}
          />
        );
      })}
      {models.length === 0 && (
        <ListRow title={words.local} sub={words.localHint} chevron href="/setup/agent" />
      )}
    </List>
  );
}
