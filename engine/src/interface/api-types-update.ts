export interface UpdateStatus {
  current: string;
  latest?: string;
  notes?: string;
  checked?: string;
  ready: boolean;
  source: "release" | "git";
}
