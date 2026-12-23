import { test } from "node:test";
import assert from "node:assert/strict";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { loadAll } from "../src/core/files.ts";
import { goalView } from "../src/reports/goals.ts";
import { makeBrain } from "./fixture.ts";

const LIFT = "goals/lift-more.md";

function historyOf(sections: string) {
  const root = makeBrain();
  writeFileSync(join(root, LIFT), `---\ntype: Goal\ntitle: Lift more\ndescription: Get strong.\nstatus: active\nareas: [fitness]\n---\n\n${sections}\n`);
  return goalView(loadAll(root), LIFT)!.history.map((h) => [h.date, h.text, h.kind]);
}

test("the history holds ticked targets, ticked rows and dated wins, the newest first", () => {
  const history = historyOf(
    "# Targets\n\n- [ ] Squat\n  - [x] 275 lb × 8 · done 2026-10-18\n  - [ ] 285 lb × 8\n- [x] Run 5 km · done 2026-03-05\n\n# Wins\n\n- 2025-09-06 · First gym session with Theo\n- 2026-10-20 · Slept 8 hours · all week\n",
  );
  assert.deepEqual(history, [
    ["2026-10-20", "Slept 8 hours · all week", "win"],
    ["2026-10-18", "Squat: 275 lb × 8", "row"],
    ["2026-03-05", "Run 5 km", "target"],
    ["2025-09-06", "First gym session with Theo", "win"],
  ]);
});

test("a row ticked by hand with no date stays in the history, after the dated ones", () => {
  const history = historyOf("# Targets\n\n- [ ] Squat\n  - [x] 225 lb × 8\n  - [x] 275 lb × 8 · done 2026-10-18");
  assert.deepEqual(history, [["2026-10-18", "Squat: 275 lb × 8", "row"], ["", "Squat: 225 lb × 8", "row"]]);
});

test("the history leaves out ticked to-dos, wins with no date and deleted targets", () => {
  const history = historyOf("# Targets\n\n- [x] Bench · done 2026-10-01 · dropped\n\n# To-dos\n\n- [x] Buy a belt · done 2026-10-02\n\n# Wins\n\n- Felt strong");
  assert.deepEqual(history, []);
});
