import type { WriteResult } from "./api-types.ts";

export type LineKind = "to-do" | "fact" | "feeling";

export interface SortedLine {
  line: string;
  text: string;
  kind: LineKind;
  check: boolean;
}

export interface SortedSubject {
  path: string;
  title: string;
  lines: SortedLine[];
}

export interface SortedResponse {
  count: number;
  subjects: SortedSubject[];
}

export interface MoveLineRequest {
  path: string;
  line: string;
  into: string;
}

export interface TagsRequest {
  path: string;
  line?: string;
  add?: string[];
  remove?: string[];
}

export interface TagWord {
  slug: string;
  word: string;
}

export interface TagsResponse extends WriteResult {
  path: string;
  line?: string;
  body?: string;
  tags: TagWord[];
}

export interface TagCount extends TagWord {
  count: number;
}

export interface TagListResponse {
  tags: TagCount[];
}

export interface MoveLineResponse extends WriteResult {
  into: string;
  line: string;
}

export interface DeleteLineResponse extends WriteResult {
  path: string;
  line: string;
}
