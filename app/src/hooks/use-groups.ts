import { useEffect, useSyncExternalStore } from "react";
import { groupsState, loadGroups, onGroupsChange, type GroupsState } from "@/lib/sync/groups.ts";

export function useGroups(): GroupsState {
  const state = useSyncExternalStore(onGroupsChange, groupsState);
  useEffect(() => {
    void loadGroups();
  }, []);
  return state;
}
