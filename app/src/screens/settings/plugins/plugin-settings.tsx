import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import {
  oneFieldSheet,
  type OneFieldWords,
} from "@/components/one-field-sheet/one-field-sheet.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { copyLine } from "@/lib/flows/plugins/plugins-flow.ts";
import type { Plugin, PluginField } from "@/lib/sync/plugins-api.ts";
import { PluginCopyRow } from "./plugin-copy-row.tsx";
import { isBadAddress } from "./plugin-steps.ts";
import type { PluginBox } from "./use-plugins.ts";

const words = copy.plugins;

function sheetWords({ key, label, kind }: PluginField): OneFieldWords {
  return {
    title: words.change(label),
    label,
    button: copy.common.save,
    secret: kind === "secret",
    help: (typed) =>
      typed && isBadAddress(key, typed)
        ? { text: words.badAddress, tone: "alert", refuses: true }
        : undefined,
  };
}

function savedValue({ kind, saved, value }: PluginField): string | undefined {
  if (kind !== "secret") return value;
  return saved ? words.keyOnServer : undefined;
}

export function PluginSettings({ plugin, box }: { plugin: Plugin; box: PluginBox }) {
  const { name, setup } = plugin;
  const fields = setup.filter(({ kind }) => kind !== "choice" && kind !== "oauth");

  async function edit(field: PluginField) {
    const typed = await oneFieldSheet(sheetWords(field), field.value);
    if (!typed || typed === field.value) return;
    if (await box.save(name, { setup: { [field.key]: typed } })) toast(words.saved(field.label));
  }

  if (!fields.length) return null;
  return (
    <section>
      <SectionHeader title={words.settings} />
      <List label={words.settings}>
        {fields.map((field) =>
          field.kind === "copy" ? (
            <PluginCopyRow
              key={field.key}
              field={field}
              onCopy={() => copyLine(name, field, box.save)}
            />
          ) : (
            <ListRow
              key={field.key}
              title={field.label}
              sub={savedValue(field)}
              chevron
              onClick={() => void edit(field)}
            />
          ),
        )}
      </List>
    </section>
  );
}
