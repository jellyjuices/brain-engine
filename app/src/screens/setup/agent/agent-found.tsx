import { CheckIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { isSameModel } from "@/lib/sync/agent-api.ts";
import { SetupStep, type SetupStepProps } from "../setup-step.tsx";
import type { ModelSearch } from "./use-model-search.ts";

const words = copy.setup.agent;

export interface AgentFoundProps {
  search: ModelSearch;
  ways: Pick<SetupStepProps, "onClose" | "onSkip">;
  onApps: () => void;
}

export function AgentFound({ search, ways, onApps }: AgentFoundProps) {
  const { status, models, model, pick, check } = search;
  const name = model?.name ?? "";
  return (
    <SetupStep
      {...ways}
      question={words.question}
      nextLabel={words.confirm(name)}
      nextBusy={status === "checking"}
      nextBusyLabel={words.checking(name)}
      onNext={check}
    >
      <SectionHeader size="sm" title={words.private} as="h3" />
      <List label={words.private}>
        {models.map((found) => (
          <ListRow
            key={`${found.url} ${found.name}`}
            title={found.name}
            sub={found.from}
            end={
              isSameModel(found, model) && <CheckIcon aria-label={copy.sort.picked(found.name)} />
            }
            onClick={() => pick(found)}
          />
        ))}
      </List>
      <SectionHeader size="sm" title={words.online} as="h3" />
      <List label={words.online}>
        <ListRow title={words.useApp} sub={words.useAppHint} chevron onClick={onApps} />
      </List>
    </SetupStep>
  );
}
