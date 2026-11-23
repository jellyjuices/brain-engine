import { SEP } from "../../shared/line/index.ts";

export const oneLine = (text: string) => text.replace(/\s+/g, " ").trim().split(SEP).join(", ");

export const byToken = (by: string) => `by ${oneLine(by)}`;

export const withBy = (line: string, by: string) => `${line}${SEP}${byToken(by)}`;
