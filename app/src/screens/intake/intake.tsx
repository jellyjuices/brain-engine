import { useRoute } from "@/hooks/use-route.ts";
import { IntakeAsked } from "./intake-asked.tsx";
import { IntakeQueue } from "./intake-queue.tsx";

export function IntakeScreen() {
  const { params } = useRoute();
  const about = params.get("about");
  const line = params.get("line");
  if (about && line) return <IntakeAsked key={`${about}\n${line}`} path={about} line={line} />;
  return <IntakeQueue />;
}
