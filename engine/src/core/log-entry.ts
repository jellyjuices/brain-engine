export interface UndoStep {
  path: string;
  line: number;
  removed: string[];
  added: string[];
  file?: "made" | "gone";
}

export interface LogEntry {
  at: string;
  msg: string;
  id?: string;
  undo?: UndoStep[];
  undoes?: string;
  locked?: string[];
}
