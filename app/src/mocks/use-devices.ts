import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import {
  devicesIn,
  NEW_DEVICE,
  type DevicesScene,
  type LinkedDevice,
  type NewDevice,
} from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";
import { WAITING_ADDS } from "./pairing-data.ts";

const ANSWER_MS = 1500;
const LINK_MS = 3500;

type Load = "ready" | "loading" | "offline" | "error";

export interface UnsentAdds {
  count: number;
  send: () => void;
}

export interface DevicesOptions {
  scene: DevicesScene;
  unsent?: UnsentAdds;
  onDeletedThis?: (unsent: number) => void;
}

function firstLoad(scene: DevicesScene): Load {
  return scene === "offline" || scene === "error" ? scene : "ready";
}

function useLater() {
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach((timer) => clearTimeout(timer));
  }, []);
  return (work: () => void, ms: number) => {
    timers.current.add(window.setTimeout(work, ms));
  };
}

export function useDevices({ scene, unsent, onDeletedThis }: DevicesOptions) {
  const [load, setLoad] = useState(() => firstLoad(scene));
  const [devices, setDevices] = useState(() => devicesIn(scene));
  const [waiting, setWaiting] = useState(scene === "waiting" ? WAITING_ADDS : 0);
  const later = useLater();
  const adds = unsent ?? { count: waiting, send: () => setWaiting(0) };

  function change(id: string, next: Partial<LinkedDevice>) {
    setDevices((now) => now.map((device) => (device.id === id ? { ...device, ...next } : device)));
  }

  function answerLoad() {
    setLoad(scene === "offline" ? "offline" : "ready");
    if (scene === "offline") toast(DEVICES_WORDS.stillOffline, { tone: "offline" });
  }

  function loadAgain() {
    setLoad("loading");
    later(answerLoad, ANSWER_MS);
  }

  function rename(id: string, name: string) {
    change(id, { name });
    toast(DEVICES_WORDS.renamed(name));
  }

  function forget({ id, name, current }: LinkedDevice) {
    if (current && onDeletedThis) return onDeletedThis(adds.count);
    setDevices((now) => now.filter((device) => device.id !== id));
    toast(DEVICES_WORDS.deleted(name), { tone: "deleted" });
  }

  function remove(device: LinkedDevice) {
    change(device.id, { run: "deleting" });
    later(() => forget(device), ANSWER_MS);
  }

  function add(device: NewDevice): string {
    const id = crypto.randomUUID();
    setDevices((now) => [...now, { ...NEW_DEVICE, ...device, id }]);
    return id;
  }

  function link(): string {
    const id = crypto.randomUUID();
    const starting: LinkedDevice = {
      ...NEW_DEVICE,
      id,
      name: DEVICES_WORDS.newName,
      run: "linking",
    };
    setDevices((now) => [...now, starting]);
    later(() => change(id, { ...NEW_DEVICE, run: undefined }), LINK_MS);
    return id;
  }

  function send() {
    adds.send();
    toast(DEVICES_WORDS.sent(adds.count));
  }

  return { load, devices, unsent: adds.count, send, loadAgain, rename, remove, add, link };
}

export type Devices = ReturnType<typeof useDevices>;
