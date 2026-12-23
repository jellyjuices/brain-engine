import { useRoute } from "@/hooks/use-route.ts";
import { GoalsPage } from "./goals-page.tsx";
import { StoppedGoals } from "./stopped-goals.tsx";

export function GoalsScreen() {
  const { rest } = useRoute();
  return rest === "stopped" ? <StoppedGoals /> : <GoalsPage />;
}
