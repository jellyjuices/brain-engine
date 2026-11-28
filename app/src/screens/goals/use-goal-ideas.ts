import { useEffect, useState } from "react";
import type { GoalIdea } from "@shared/groups/index.ts";
import { onStoreChange } from "@/lib/storage/store.ts";
import { fetchGoalIdeas, onGoalIdeasChange } from "@/lib/sync/goal-ideas.ts";

export function useGoalIdeas(): GoalIdea[] {
  const [ideas, setIdeas] = useState<GoalIdea[]>([]);

  useEffect(() => {
    let alive = true;
    function load() {
      void fetchGoalIdeas().then((next) => alive && setIdeas(next));
    }
    load();
    const stopStore = onStoreChange(load);
    const stopIdeas = onGoalIdeasChange(load);
    return () => {
      alive = false;
      stopStore();
      stopIdeas();
    };
  }, []);

  return ideas;
}
