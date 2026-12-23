export type UpdateStep = "download" | "install" | "migrate" | "restart" | "check" | "app";

export type UpdateState = "running" | "done" | "failed" | "appFailed";

export interface UpdateRun {
  to: string;
  step: UpdateStep;
  state: UpdateState;
  reason?: string;
  finished?: string;
}

export interface UpdateStatus {
  current: string;
  latest?: string;
  notes?: string;
  checked?: string;
  checkFailed?: true;
  ready: boolean;
  source: "release" | "git";
  run?: UpdateRun;
}
