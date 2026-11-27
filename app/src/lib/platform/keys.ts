interface KeyLike {
  key: string;
  metaKey: boolean;
  ctrlKey: boolean;
  altKey: boolean;
  shiftKey: boolean;
  nativeEvent: { isComposing: boolean };
}

export type LiveKey = "bold" | "italic" | "undo" | "redo" | "submit";

export function liveKey(e: KeyLike): LiveKey | null {
  if (!(e.metaKey || e.ctrlKey) || e.altKey) return null;
  const key = e.key.toLowerCase();
  if (key === "enter") return e.nativeEvent.isComposing ? null : "submit";
  if (key === "b") return "bold";
  if (key === "i") return "italic";
  if (key === "z") return e.shiftKey ? "redo" : "undo";
  if (key === "y" && e.ctrlKey && !e.metaKey) return "redo";
  return null;
}
