import "goose-ds/styles.css";
import "./styles/goose-theme.css";
import "./styles/global.css";

import { LOCKED_EVENT, UNLINKED_EVENT } from "./lib/sync/api.ts";
import { openLink, showLinkPages } from "./lib/flows/link/link-flow.ts";
import { takeLinkCode } from "./lib/lock/link-code.ts";
import { linkStep, subscribeLink } from "./lib/lock/link-state.ts";
import { mountLink } from "./screens/link/mount-link.tsx";
import { mountLock } from "./screens/lock/mount-lock.tsx";
import {
  expireSession,
  isUnlocked,
  setOnMac,
  subscribeSession,
  watchSession,
} from "./lib/lock/session.ts";
import { lockVault, unlockOnMac } from "./lib/lock/vault.ts";
import { takeNotice } from "./lib/lock/notice.ts";
import { toast } from "./components/toast/toast-store.ts";
import { onHomeServer } from "./lib/platform/this-device.ts";
import { trackViewport } from "./lib/platform/viewport.ts";
import { copy } from "@/content/index.ts";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { shareToText } from "@/lib/notes/capture.ts";

if (location.pathname === "/share") {
  requestAdd({ text: shareToText(new URLSearchParams(location.search)) });
  history.replaceState(null, "", "/");
}

const arrivedCode = takeLinkCode();

const app = document.getElementById("app") as HTMLElement;
let unmount: (() => void) | null = null;
let mounting: Promise<void> | null = null;

function lockApp() {
  unmount?.();
  unmount = null;
  app.replaceChildren();
  lockVault();
  document.title = copy.common.appName;
}

function openApp() {
  if (unmount || mounting) return;
  mounting = import("./shell/app.tsx")
    .then(({ mountApp }) => {
      if (isUnlocked() && !linkStep() && !unmount) {
        unmount = mountApp(app);
        const notice = takeNotice();
        if (notice) toast(notice, 7000);
      }
    })
    .finally(() => {
      mounting = null;
    });
}

function gate() {
  if (!isUnlocked()) return lockApp();
  if (!linkStep()) openApp();
}

trackViewport();
subscribeSession(gate);
subscribeLink(gate);

const ON_MAC = onHomeServer();

const NO_LOCK = import.meta.env.DEV && import.meta.env.SHOW_LOCK !== "true";

void (() => {
  if (ON_MAC || NO_LOCK) {
    void unlockOnMac().then(setOnMac, (e) => {
      console.error("Mac unlock failed", e);
      app.textContent = copy.sync.startFailed;
    });
  } else {
    watchSession();
    window.addEventListener(LOCKED_EVENT, expireSession);
    window.addEventListener(UNLINKED_EVENT, showLinkPages);
    void openLink(arrivedCode);
    mountLink();
    mountLock();
    gate();
  }
})();

if (!ON_MAC && "serviceWorker" in navigator && import.meta.env.PROD) {
  void navigator.serviceWorker.register("/sw.js").catch(() => {});
}
