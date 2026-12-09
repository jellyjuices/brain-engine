export type Screen = "find" | "ask" | "brain" | "person" | "timeline";
export type Go = (to: Screen | "back") => void;
