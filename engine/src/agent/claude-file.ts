import { readFileSync } from "node:fs";
import { engineVersion } from "../core/engine.ts";
import { readLook } from "../core/look.ts";
import { zipOf } from "./zip.ts";

export const CLAUDE_FILE_NAME = "brain.mcpb";

const SCRIPT = new URL("./claude-script.cjs", import.meta.url);
const SCRIPT_NAME = "server/index.cjs";
const NO_NAME = "Brain";

const manifestOf = (name: string) => ({
  manifest_version: "0.3",
  name: "brain",
  display_name: name,
  version: engineVersion(),
  description: `Find, add and change the notes and to-dos in ${name}.`,
  author: { name },
  server: {
    type: "node",
    entry_point: SCRIPT_NAME,
    mcp_config: {
      command: "node",
      args: [`\${__dirname}/${SCRIPT_NAME}`],
      env: { BRAIN_ADDRESS: "${user_config.address}", BRAIN_TOKEN: "${user_config.token}" },
    },
  },
  tools_generated: true,
  user_config: {
    address: { type: "string", title: "Address", description: "Paste the address from your brain.", required: true },
    token: { type: "string", title: "Token", description: "Paste the token from your brain.", sensitive: true, required: true },
  },
});

export function claudeFile(root: string): Buffer {
  const name = readLook(root)?.brand?.name ?? NO_NAME;
  return zipOf([
    { name: "manifest.json", text: `${JSON.stringify(manifestOf(name), null, 2)}\n` },
    { name: SCRIPT_NAME, text: readFileSync(SCRIPT, "utf8") },
  ]);
}
