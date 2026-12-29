import { List } from "@/components/list/list.tsx";
import { PluginCard } from "@/components/plugin-card/plugin-card.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { faultsOf, type Plugin } from "@/lib/sync/plugins-api.ts";
import { cardState } from "./plugin-steps.ts";

export interface PluginCardsProps {
  plugins: Plugin[];
  onOpen: (name: string) => void;
}

function CardGroup({ title, plugins, onOpen }: PluginCardsProps & { title: string }) {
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
            state={cardState(plugin)}
            onClick={() => onOpen(plugin.name)}
          />
        ))}
      </List>
    </section>
  );
}

export function PluginCards({ plugins, onOpen }: PluginCardsProps) {
  const brokenFirst = [...faultsOf(plugins), ...plugins.filter(({ state }) => state === "on")];
  const others = plugins.filter((plugin) => !brokenFirst.includes(plugin));
  return (
    <>
      <CardGroup title={copy.plugins.connected} plugins={brokenFirst} onOpen={onOpen} />
      <CardGroup title={copy.plugins.available} plugins={others} onOpen={onOpen} />
    </>
  );
}
