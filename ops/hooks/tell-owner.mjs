import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

let input = {};
try {
  input = JSON.parse(readFileSync(0, "utf8"));
} catch {
  process.exit(0);
}
if (input.stop_hook_active) process.exit(0);

const root = process.env.CLAUDE_PROJECT_DIR ?? input.cwd ?? process.cwd();
const file = join(root, "docs", "ai-decisions.json");
if (!existsSync(file)) process.exit(0);

let untold = [];
try {
  untold = JSON.parse(readFileSync(file, "utf8")).decisions.filter(
    (entry) => entry.rank === "high" && entry.told_owner === false,
  );
} catch {
  process.exit(0);
}
if (untold.length === 0) process.exit(0);

const lines = untold.map((entry) => `- ${entry.id}: ${entry.decision}`).join("\n");
console.log(
  JSON.stringify({
    decision: "block",
    reason: `Tell the owner these high AI decisions in one line each, then run: npm run decision -- told\n${lines}`,
  }),
);
