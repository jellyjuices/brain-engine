export type OnlineStep = "signIn";

export type OnlinePartId = "open" | "finish";

export type OnlinePartState = "waiting" | "working" | "done" | "failed";

export type OnlineProblem = "failed" | "offline" | "accounts";

export interface OnlinePart {
  id: OnlinePartId;
  state: OnlinePartState;
}

export interface OnlineAccount {
  id: string;
  name: string;
}

export interface OnlineState {
  step: OnlineStep;
  parts: OnlinePart[];
  problem?: OnlineProblem;
  account?: OnlineAccount;
  brainUrl?: string;
  address?: string;
}
