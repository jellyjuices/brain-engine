import { SetupProblem } from "@/screens/setup/setup-problem.tsx";
import type { Problem } from "./go-online-data.ts";

export function GoOnlineProblem({ what, safe, next }: Problem) {
  return <SetupProblem what={what} safe={safe} next={next} />;
}
