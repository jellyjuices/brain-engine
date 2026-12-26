import clsx from "clsx";
import { useState, type ReactNode } from "react";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { copy } from "@/content/index.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { goTab, HOME, type Route, type ScreenName } from "@/lib/platform/router.ts";
import host from "@/shell/screen-host.module.css";
import { ScreenHost } from "@/shell/screen-host.tsx";
import { ShellFrame } from "@/shell/shell-frame/shell-frame.tsx";
import { hasBottomBar } from "@/shell/tab-bar/tab-bar-screens.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { isBrainView, viewOfNote } from "./desktop-brain-data.ts";
import { DesktopBrain, DesktopNote } from "./desktop-brain.tsx";
import { DesktopFind } from "./desktop-find.tsx";
import { DesktopGoals } from "./desktop-goals.tsx";
import { DesktopInbox } from "./desktop-inbox.tsx";
import { showSample } from "./desktop-store.ts";
import { DESKTOP_WORDS } from "./desktop-words.ts";
import styles from "./desktop.module.css";
import { SettingsPages } from "./settings-page-groups.tsx";

function DesktopSettings() {
  return (
    <main className={styles.frame} aria-label={copy.nav.settings}>
      <div className={styles.corner} aria-hidden />
      <div className={clsx(styles.pane, styles.full)}>
        <SettingsPages view="works" />
      </div>
    </main>
  );
}

function OtherPage() {
  return (
    <div className={clsx(styles.frame, styles.plain)}>
      <div className={styles.corner} aria-hidden />
      <ScreenHost />
    </div>
  );
}

function SplitPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className={host.screenHost}>
      <main className={host.screen} aria-label={title}>
        {children}
      </main>
    </div>
  );
}

const PAGES: Partial<Record<ScreenName, ReactNode>> = {
  todos: <ScreenHost />,
  inbox: (
    <SplitPage title={copy.nav.inbox}>
      <DesktopInbox />
    </SplitPage>
  ),
  goals: (
    <SplitPage title={copy.nav.goals}>
      <DesktopGoals />
    </SplitPage>
  ),
  goal: (
    <SplitPage title={copy.nav.goals}>
      <DesktopGoals />
    </SplitPage>
  ),
  brain: (
    <SplitPage title={copy.nav.brain}>
      <DesktopBrain />
    </SplitPage>
  ),
  note: (
    <SplitPage title={copy.nav.brain}>
      <DesktopNote />
    </SplitPage>
  ),
  find: (
    <SplitPage title={copy.nav.search}>
      <DesktopFind />
    </SplitPage>
  ),
  settings: <DesktopSettings />,
};

function pageFor({ name, rest }: Route): ReactNode {
  if (name === "note" && !isBrainView(viewOfNote(rest))) return <OtherPage />;
  return PAGES[name] ?? <OtherPage />;
}

function DesktopShell() {
  const route = useRoute();
  const wide = useShellLayout() === "wide";
  return (
    <>
      <ShellFrame>{wide ? pageFor(route) : <ScreenHost />}</ShellFrame>
      <Toasts low={!wide && !hasBottomBar(route)} />
    </>
  );
}

export function DesktopApp() {
  const [view, setView] = useState("full");

  async function show(next: string) {
    setView(next);
    await showSample(next);
    goTab(HOME);
  }

  return (
    <div className={styles.stage}>
      <div className={styles.sample}>
        <p className={styles.label}>{DESKTOP_WORDS.t1}</p>
        <ViewTabs
          views={DESKTOP_WORDS.views}
          value={view}
          onValueChange={(next) => void show(next)}
          label={DESKTOP_WORDS.sample}
        />
      </div>
      <DesktopShell key={view} />
    </div>
  );
}
