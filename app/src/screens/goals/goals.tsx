import { useRoute } from "@/hooks/use-route.ts";
import { useDesktopLayout } from "@/shell/split/desktop-layout.ts";
import { GoalsPage } from "./goals-page.tsx";
import { StoppedGoals } from "./stopped-goals.tsx";

export function GoalsScreen() {
  const { rest } = useRoute();
  const { split } = useDesktopLayout();
  return rest === "stopped" && !split ? <StoppedGoals /> : <GoalsPage />;
}
