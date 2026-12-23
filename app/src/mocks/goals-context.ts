import { createContext, useContext } from "react";
import type { GoalsState } from "./use-goals-state.ts";

export const GoalsContext = createContext<GoalsState | null>(null);

export function useGoalsMock() {
  const state = useContext(GoalsContext);
  if (!state) throw new Error("GoalsContext is missing");
  return state;
}
