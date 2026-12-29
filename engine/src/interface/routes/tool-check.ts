import { toolRefusal } from "../../core/tool-check.ts";
import { HttpError } from "../server-auth.ts";
import { type Ctx, readBody, text } from "../server-context.ts";

export async function toolCheckRoute(c: Ctx): Promise<{ refused?: string }> {
  const body = await readBody(c.req!);
  const input = body.input;
  if (!input || typeof input !== "object") throw new HttpError(400, `Send "input".`);
  const refused = toolRefusal(c.root, { tool: text(body.tool, "tool")!, cwd: text(body.cwd, "cwd")!, project: text(body.project, "project")!, input: input as Record<string, unknown> });
  return refused ? { refused } : {};
}
