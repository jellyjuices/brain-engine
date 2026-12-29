import { fetchAnswerCount } from "@/lib/sync/answers-api.ts";
import { waitFor } from "@/lib/sync/wait-for.ts";
import { useWait } from "../use-wait.ts";

export function useAnswerCheck(before: number, onAnswered: (answers: number) => void) {
  const { status, run } = useWait();

  function check() {
    let found = before;
    function hasNew(count: number) {
      found = count;
      return found > before;
    }
    void run(
      (signal) => waitFor(fetchAnswerCount, hasNew, signal),
      () => onAnswered(found),
    );
  }

  return { status, check };
}
