import { readFileSync } from "node:fs";

const YES =
  /\b(approved?|approves|yes|yep|go ahead|go for it|looks good|lgtm|ship it|build it|sounds good|do it|agreed?|final|i pick|picked|i choose|chose|let's go with|use option)\b/i;

let prompt = "";
try {
  prompt = JSON.parse(readFileSync(0, "utf8")).prompt ?? "";
} catch {
  process.exit(0);
}

if (YES.test(prompt)) {
  console.log(
    [
      "The owner may be saying yes or answering an ask. In this turn, before you end it (AGENTS.md, When the owner says yes):",
      "1. Roadmap: update docs/roadmap.md and the track file (For the owner row, Needs, State, Next, Updated date).",
      "2. Spec or intent: write the answer into the doc it changes.",
      '3. Log it: npm run decision -- owner --by "<you>" --area <track> --decision "The owner approved ..." --links <files>',
      "4. Commit those files by path, with the approval named in the message.",
    ].join("\n"),
  );
}
