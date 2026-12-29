import { useEffect } from "react";
import clsx from "clsx";
import styles from "./screen-host.module.css";
import { NoteLock } from "@/components/note-lock/note-lock.tsx";
import { useRoute } from "@/hooks/use-route.ts";
import { back, DEFAULT_ROUTE, type Route } from "@/lib/platform/router.ts";
import { SCREENS } from "./screens.ts";
import { useDesktopLayout } from "./split/desktop-layout.ts";
import { folderOfNote } from "@/screens/brain/folders.ts";
import { isEditPage, showsTabBar } from "./tab-bar/tab-bar-screens.ts";
import { copy } from "@/content/index.ts";

const PADDED = new Set(["find"]);
const FLUSH = new Set(["journal", "build", "check", "resource", "ask", "intake"]);

const LOCKS_WITH_NOTE = new Set(["goal", "timeline"]);

const KEEPS_STATE = new Set(["find", "goals", "settings"]);

function keepsColumns({ name, rest }: Route): boolean {
  return name === "brain" || (name === "note" && folderOfNote(rest) !== undefined);
}

function screenKey(route: Route, split: boolean): string {
  if (KEEPS_STATE.has(route.name) || (split && keepsColumns(route))) return route.name;
  const params = new URLSearchParams(route.params);
  params.delete("open");
  return `${route.name}/${route.rest}?${params}`;
}

function ScreenFrame({ route }: { route: Route }) {
  const { title, Component } = SCREENS[route.name];
  return (
    <main
      className={clsx(
        styles.screen,
        !showsTabBar(route) && styles.subpage,
        PADDED.has(route.name) && styles.padded,
        (FLUSH.has(route.name) || isEditPage(route)) && styles.flush,
      )}
      aria-label={title}
    >
      {LOCKS_WITH_NOTE.has(route.name) ? (
        <NoteLock path={route.rest} onBack={() => back()}>
          <Component />
        </NoteLock>
      ) : (
        <Component />
      )}
    </main>
  );
}

export function ScreenHost() {
  const route = useRoute();
  const { split } = useDesktopLayout();
  const key = screenKey(route, split);

  useEffect(() => {
    const title = SCREENS[route.name].title;
    document.title =
      route.name === DEFAULT_ROUTE ? copy.common.appName : copy.common.pageTitle(title);
  }, [route.name]);

  return (
    <div className={styles.screenHost}>
      <ScreenFrame key={key} route={route} />
    </div>
  );
}
