import { SparkleIcon, TargetIcon, XIcon } from "@/components/icons/phosphor/index.ts";
import type { GoalIdea } from "@shared/groups/index.ts";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { ideaSource } from "@/lib/notes/goal-ideas.ts";
import { copy } from "@/content/index.ts";

export interface GoalIdeaStepProps {
  idea: GoalIdea;
  onBack: () => void;
  onMake: () => void;
  onDecline: () => void;
}

export function GoalIdeaStep({ idea, onBack, onMake, onDecline }: GoalIdeaStepProps) {
  const words = copy.goals.ideas;
  return (
    <>
      <SheetHead
        title={idea.text}
        onBack={onBack}
        context={
          <>
            <SparkleIcon aria-hidden /> {ideaSource(idea)}
          </>
        }
      />
      <MenuGroups
        groups={[
          [
            {
              id: "make",
              icon: TargetIcon,
              title: words.addGoal,
              variant: "primary",
              chevron: true,
              onClick: onMake,
            },
          ],
          [{ id: "decline", icon: XIcon, title: words.decline, onClick: onDecline }],
        ]}
      />
    </>
  );
}
