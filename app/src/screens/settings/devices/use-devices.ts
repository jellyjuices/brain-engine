import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { useOnline } from "@/hooks/use-online.ts";
import { deleteLinked, renameLinked } from "@/lib/flows/link/devices-flow.ts";
import { fetchDevices, type DeviceRun, type LinkedDevice } from "@/lib/sync/devices-api.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";

export const LINK_POLL_MS = 3000;

function useDeviceList() {
  const [loaded, setLoaded] = useState<Loaded<LinkedDevice[]>>({ kind: "loading" });
  const [list, setList] = useState<LinkedDevice[]>();
  const newest = useRef(0);
  const asking = useRef(false);

  async function ask() {
    const turn = ++newest.current;
    asking.current = true;
    const answer = await fetchDevices();
    if (turn !== newest.current) return undefined;
    asking.current = false;
    if (answer.kind === "ready") {
      setList(answer.data);
      setLoaded(answer);
    }
    return answer;
  }

  async function load() {
    const answer = await ask();
    if (answer) setLoaded(answer);
    return answer;
  }

  return { loaded, setLoaded, list, setList, asking, ask, load };
}

export function useDevices() {
  const online = useOnline();
  const { loaded, setLoaded, list, setList, asking, ask, load } = useDeviceList();
  const [runs, setRuns] = useState<Record<string, DeviceRun | undefined>>({});

  useEffect(() => {
    void load();
  }, [online]);

  function poll() {
    if (document.visibilityState === "visible" && !asking.current) void ask();
  }

  async function retry() {
    setLoaded({ kind: "loading" });
    const answer = await load();
    if (answer?.kind === "offline") toast(copy.devices.stillOffline, { tone: "offline" });
  }

  function setRun(id: string, run?: DeviceRun) {
    setRuns((now) => ({ ...now, [id]: run }));
  }

  async function rename(id: string, name: string) {
    if (!(await renameLinked(id, name, () => void rename(id, name)))) return;
    setList((now) => now?.map((device) => (device.id === id ? { ...device, name } : device)));
    void ask();
  }

  async function remove(device: LinkedDevice) {
    const { id, current } = device;
    setRun(id, "deleting");
    if (!(await deleteLinked(device))) return setRun(id, "notDeleted");
    if (current) return;
    setList((now) => now?.filter((other) => other.id !== id));
    void ask();
  }

  return {
    kind: loaded.kind,
    list: list?.map((device) => ({ ...device, run: runs[device.id] ?? device.run })),
    poll,
    retry,
    rename: (id: string, name: string) => void rename(id, name),
    remove: (device: LinkedDevice) => void remove(device),
  };
}

export type DevicesState = ReturnType<typeof useDevices>;
