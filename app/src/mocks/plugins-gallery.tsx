import { ArrowClockwiseIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { OfflineIllustration } from "@/components/illustration/offline-illustration.tsx";
import { List } from "@/components/list/list.tsx";
import { PluginCard } from "@/components/plugin-card/plugin-card.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { SkeletonCards } from "@/components/skeleton-list/skeleton-cards.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { MockPlugin } from "./plugins-data.ts";
import { pluginState } from "./plugins-steps.ts";
import { PLUGIN_WORDS } from "./plugins-words.ts";
import { usePageNav } from "./settings-page-nest.tsx";
import type { PluginBox } from "./use-plugins.ts";
import { useWait } from "./use-wait.ts";

function CardGroup({ title, plugins }: { title: string; plugins: MockPlugin[] }) {
  const { open } = usePageNav();
  if (plugins.length === 0) return null;
  return (
    <section>
      <SectionHeader title={title} />
      <List variant="gallery" label={title}>
        {plugins.map((plugin) => (
          <PluginCard
            key={plugin.name}
            title={plugin.title}
            does={plugin.does}
            icon={plugin.icon}
            state={pluginState(plugin)}
            onClick={() => open(`plugin-${plugin.name}`)}
          />
        ))}
      </List>
    </section>
  );
}

function OfflinePlugins() {
  const { waiting, wait } = useWait();

  function check() {
    wait(() => toast(PLUGIN_WORDS.stillOffline, { tone: "error" }));
  }

  return (
    <EmptyState
      kind="offline"
      illustration={<OfflineIllustration />}
      title={PLUGIN_WORDS.offlineTitle}
      body={PLUGIN_WORDS.offlineBody}
      action={
        <Button
          icon={ArrowClockwiseIcon}
          busy={waiting}
          busyLabel={PLUGIN_WORDS.checking}
          disabled={waiting}
          onClick={check}
        >
          {PLUGIN_WORDS.checkAgain}
        </Button>
      }
    />
  );
}

export function PluginGallery({ view, plugins }: Pick<PluginBox, "view" | "plugins">) {
  if (view === "loading")
    return <SkeletonCards count={6} label={copy.states.loading(PLUGIN_WORDS.what)} />;
  if (view === "offline") return <OfflinePlugins />;
  const connected = plugins.filter(({ on }) => on);
  const brokenFirst = [
    ...connected.filter((plugin) => pluginState(plugin) === "broken"),
    ...connected.filter((plugin) => pluginState(plugin) === "connected"),
  ];
  return (
    <>
      <CardGroup title={PLUGIN_WORDS.connected} plugins={brokenFirst} />
      <CardGroup title={PLUGIN_WORDS.available} plugins={plugins.filter(({ on }) => !on)} />
    </>
  );
}
