import { AsyncLocalStorage } from "node:async_hooks";
import type { Note } from "./notes.ts";

export interface AiView {
  readonly root: string;
  readonly hidden: ReadonlySet<string>;
  readonly hasWords: boolean;
  readonly hasCuts: boolean;
  hides(note: Note): boolean;
  holdsWord(text: string): boolean;
  hide(path: string, text: string): string;
  names(text: string): boolean;
  restore(path: string, text: string): string;
  toWrite(fullPath: string, text: string): string;
}

const views = new AsyncLocalStorage<AiView | undefined>();

export const aiView = (): AiView | undefined => views.getStore();

export const inAiView = <T>(view: AiView, fn: () => T): T => views.run(view, fn);

export const seeingAll = <T>(fn: () => T): T => views.run(undefined, fn);

export const isHiddenPath = (path: string): boolean => aiView()?.hidden.has(path) ?? false;

export const shownText = (path: string, text: string): string => aiView()?.hide(path, text) ?? text;

export const hiddenJson =(): string => JSON.stringify([...(aiView()?.hidden ?? [])]);
