import { AskButton } from "@/components/ask-button/ask-button.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import header from "@/components/page-header/page-header.module.css";
import { copy } from "@/content/index.ts";
import { backUp, HOME } from "@/lib/platform/router.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { isDeep, parentPath, useShownPage, type PageId } from "./page-ids.ts";
import { SETTINGS_PAGES } from "./settings-pages.ts";
import { SettingsRoot } from "./settings-root.tsx";
import styles from "./settings.module.css";
import { usePageFocus } from "./use-page-focus.ts";
import { useSettings, type SettingsState } from "./use-settings.ts";

function RootView({ settings, wide }: { settings: SettingsState; wide: boolean }) {
  return (
    <>
      <PageHeader title={copy.settings.title} glow={!wide} fallback={wide ? undefined : HOME} />
      <div className={styles.body}>
        <SettingsRoot settings={settings} />
      </div>
    </>
  );
}

interface PageViewProps {
  page: PageId;
  settings: SettingsState;
  wide: boolean;
}

function PageView({ page, settings, wide }: PageViewProps) {
  const { title, sub, awaySub, ownHeader, offlineSign, Body } = SETTINGS_PAGES[page];
  const hasBack = !wide || isDeep(page);
  if (ownHeader) return <Body settings={settings} />;
  return (
    <>
      <PageHeader
        title={title}
        sub={settings.away && awaySub ? awaySub : sub}
        action={offlineSign?.(settings) && <AskButton offlineLabel={copy.states.offlineSign} />}
        glow={!wide}
        onBack={hasBack ? () => backUp(parentPath(page)) : undefined}
      />
      <div className={styles.body}>
        <Body settings={settings} />
      </div>
    </>
  );
}

export function SettingsScreen() {
  const settings = useSettings();
  const shown = useShownPage();
  const wide = useShellLayout() === "wide";
  const page = usePageFocus(shown);
  return (
    <div className={wide ? styles.wide : undefined}>
      {wide && <div className={header.pageCorner} aria-hidden />}
      {wide && (
        <div className={styles.side}>
          <RootView settings={settings} wide />
        </div>
      )}
      <div key={shown} ref={page} tabIndex={-1} className={styles.page}>
        {shown ? (
          <PageView page={shown} settings={settings} wide={wide} />
        ) : (
          <RootView settings={settings} wide={wide} />
        )}
      </div>
    </div>
  );
}
