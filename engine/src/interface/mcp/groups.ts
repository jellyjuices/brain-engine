import { HttpError } from "../server-auth.ts";
import { obj, oneOf, req, str } from "./schema.ts";
import type { Json } from "./schema.ts";
import { findTool, TOOLS, type Tool } from "./tools.ts";

interface Group {
  about: string;
  tools: readonly string[];
}

export const GROUPS: Record<string, Group> = {
  search: { about: "Look things up and read notes.", tools: ["ask", "find", "read_note", "changes", "find_references", "relations"] },
  todos: { about: "Add, read and change to-dos.", tools: ["add", "todos", "today", "done", "move", "edit_todo", "delete_todo", "skip"] },
  notes: { about: "Make, edit, tag and link notes.", tools: ["make_note", "edit_note", "tag", "tags", "add_relation", "fix_file_names"] },
  sort: { about: "Sort what waits in the Inbox, and fix a sort.", tools: ["unsorted", "sort", "sorted", "move_line"] },
  goals: { about: "Read goals and decisions.", tools: ["goals", "goal", "decision"] },
  intake: { about: "Run the intake questions.", tools: ["intake_next", "intake_status", "intake_save", "intake_skip", "intake_track"] },
  server: { about: "Undo a change, read the log, see the home helper's jobs.", tools: ["undo", "log", "jobs"] },
};

export const FIRST: readonly string[] = ["ask", "find", "read_note", "add", "todos", "today", "done", "undo"];
const ALL = "all";
export const MORE_TOOLS = "more_tools";
export const USE_TOOL = "use_tool";

const GROUP_NAMES = Object.keys(GROUPS);
const HOW = "Call more_tools with a group to see its tools and their inputs. Then run one with use_tool.";

interface MoreInput {
  group?: string;
}

interface UseInput {
  name: string;
  arguments?: Json;
}

const META: Json[] = [
  {
    name: MORE_TOOLS,
    description: "The other tool groups, or the tools of one group with their inputs. Call when no listed tool fits.",
    inputSchema: obj<MoreInput>({ group: oneOf(GROUP_NAMES, "Leave it out to see the groups.") }).schema,
    annotations: { readOnlyHint: true, destructiveHint: false, openWorldHint: false },
  },
  {
    name: USE_TOOL,
    description: "Run a tool that more_tools showed, by its name.",
    inputSchema: obj<UseInput>({ name: req(str("The tool name.")), arguments: { type: "object", description: "The inputs of that tool." } }).schema,
    annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: false },
  },
];

function pickedNames(pick: string | null): readonly string[] {
  const asked = (pick ?? "").split(",").map((word) => word.trim()).filter(Boolean);
  const groups = asked.filter((word) => Object.hasOwn(GROUPS, word));
  return groups.length ? groups.flatMap((word) => GROUPS[word].tools) : FIRST;
}

export function listedTools(pick: string | null): Json[] {
  if (pick?.trim() === ALL) return TOOLS.map((tool) => tool.def);
  const names = new Set(pickedNames(pick));
  return [...TOOLS.filter((tool) => names.has(tool.def.name)).map((tool) => tool.def), ...META];
}

const shownTool = ({ def }: Tool): Json => ({ name: def.name, description: def.description, inputSchema: def.inputSchema });

export function moreTools(args: Json): string {
  const group = args.group;
  if (group === undefined || group === null || group === "") return [HOW, ...GROUP_NAMES.map((name) => `${name}: ${GROUPS[name].about} Tools: ${GROUPS[name].tools.join(", ")}.`)].join("\n");
  if (typeof group !== "string" || !Object.hasOwn(GROUPS, group)) throw new HttpError(400, `"group" must be one of: ${GROUP_NAMES.join(", ")}.`);
  const tools = GROUPS[group].tools.flatMap((name) => findTool(name) ?? []);
  return `Run one with use_tool: pass its name, and its inputs as arguments.\n${JSON.stringify(tools.map(shownTool))}`;
}
