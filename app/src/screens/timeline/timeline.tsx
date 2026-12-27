import { useRoute } from "@/hooks/use-route.ts";
import { MeTimeline } from "./me-timeline.tsx";
import { SubjectTimeline } from "./subject-timeline.tsx";

export function TimelineScreen() {
  const { rest } = useRoute();
  return rest === "me" ? <MeTimeline /> : <SubjectTimeline path={rest} />;
}
