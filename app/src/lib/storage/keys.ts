export const DB_NAME = "brain";

export const STORE = {
  outbox: "outbox",
  notes: "notes",
  meta: "meta",
  keys: "keys",
  vectors: "vectors",
} as const;

export const META = {
  lastSync: "lastSync",
  recentSearches: "recent",
  conflicts: "conflicts",
  draft: "draft:",
  groups: "groups",
  checkDraft: "check:",
  goals: "goals",
  goal: "goal:",
  privateWords: "privateWords",
} as const;

export const VECTORS = {
  modelRow: "#model",
} as const;

export const SESSION = {
  unlockedUntil: "brain:unlocked-until",
  lapsed: "brain:session-lapsed",
} as const;

export const LOCAL = {
  fingerprintCredential: "brain:fingerprint-credential",
  careOff: "brain:care-off",
  aiChoice: "brain:ai",
  lockAfter: "brain:lock-after",
  voiceReady: "brain:voice-ready",
  updateRun: "brain:update-run",
  unnamedDevice: "brain:unnamed-device",
  approvalWait: "brain:approval-wait",
  deviceLink: "brain:device-link",
  homeTip: "brain:home-tip",
  legacyRecent: "brain.recent",
} as const;
