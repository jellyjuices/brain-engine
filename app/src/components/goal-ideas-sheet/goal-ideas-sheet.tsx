import { SparkleIcon } from "@/components/icons/phosphor/index.ts";
import { useState } from "react";
import type { GoalIdea } from "@shared/groups/index.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { openSheet, type Finish } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { ideaSource } from "@/lib/notes/goal-ideas.ts";
import { copy } from "@/content/index.ts";
import { GoalIdeaStep } from "./goal-idea-step.tsx";

interface BodyProps {
  ideas: GoalIdea[];
  onDecline: (idea: GoalIdea) => void;
  finish: Finish<GoalIdea>;
}

function GoalIdeasBody({ ideas, onDecline, finish }: BodyProps) {
  const [left, setLeft] = useState(ideas);
  const [current, setCurrent] = useState<string | null>(null);
  const idea = left.find((i) => i.id === current);

  function decline(gone: GoalIdea) {
    onDecline(gone);
    const rest = left.filter((i) => i.id !== gone.id);
    setLeft(rest);
    setCurrent(null);
    if (rest.length === 0) finish(null);
  }

  if (idea)
    return (
      <GoalIdeaStep
        idea={idea}
        onBack={() => setCurrent(null)}
        onMake={() => finish(idea)}
        onDecline={() => decline(idea)}
      />
    );
  return (
    <>
      <SheetHead title={copy.goals.ideas.title} />
      <List variant="ghost">
        {left.map((i) => (
          <ListRow
            key={i.id}
            icon={SparkleIcon}
            title={i.text}
            sub={ideaSource(i)}
            chevron
            onClick={() => setCurrent(i.id)}
          />
        ))}
      </List>
    </>
  );
}

export function goalIdeasSheet(
  ideas: GoalIdea[],
  onDecline: (idea: GoalIdea) => void,
): Promise<GoalIdea | null> {
  return openSheet<GoalIdea>(copy.goals.ideas.title, (finish) => (
    <GoalIdeasBody ideas={ideas} onDecline={onDecline} finish={finish} />
  ));
}
