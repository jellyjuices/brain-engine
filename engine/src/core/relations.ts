import { SEP } from "../../shared/line/index.ts";
import type { Relation } from "../../shared/relations/index.ts";

const HEADING_OF_TYPE: Record<string, string> = { Person: "# People", Group: "# Groups", Project: "# Projects", Place: "# Places", Thing: "# Things", Topic: "# Topics", Goal: "# Goals", Decision: "# Decisions" };

export const headingForType = (type: string | undefined): string => HEADING_OF_TYPE[type ?? ""] ?? "# Related";

export const relationWords = ({ role, time }: Pick<Relation, "role" | "time">): string => [role, time].filter(Boolean).join(SEP);
