import { useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { TextField } from "@/components/field/text-field.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import {
  PLUGIN_WORDS,
  pluginStatus,
  statusLine,
  type PluginField,
  type PluginSample,
} from "./plugins-data.ts";
import styles from "./plugins-mock.module.css";

interface SetupProps {
  plugin: PluginSample;
  withSwitch: boolean;
  onChange: (plugin: PluginSample) => void;
}

export function PluginSetupSheet({
  plugin,
  onClose,
  ...rest
}: Omit<SetupProps, "plugin"> & { plugin: PluginSample | undefined; onClose: () => void }) {
  if (!plugin) return null;
  const title = rest.withSwitch ? plugin.title : PLUGIN_WORDS.setUp(plugin.title);
  return (
    <Sheet
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      header={<SheetHead title={title} />}
      closeLabel={copy.common.close}
    >
      <p className={styles.note}>{plugin.does}</p>
      <PluginSetup key={plugin.name} plugin={plugin} {...rest} />
    </Sheet>
  );
}

function PluginSetup({ plugin, withSwitch, onChange }: SetupProps) {
  const status = pluginStatus(plugin);
  const texts = plugin.setup.filter((f) => f.kind === "text");
  const rows = plugin.setup.filter((f) => f.kind !== "text");
  const waitsFor = status.state === "on" ? undefined : texts[0]?.label;

  function saveText(field: PluginField, value: string) {
    onChange({
      ...plugin,
      setup: plugin.setup.map((f) => (f.key === field.key ? { ...f, value } : f)),
    });
    toast(copy.toast.savedTo(plugin.title));
  }

  return (
    <>
      {withSwitch && (
        <List variant="ghost" label={plugin.title}>
          <ListRow
            title={<span id="plugin-sheet-switch">{plugin.title}</span>}
            sub={PLUGIN_WORDS.states[status.state]}
            end={
              <Switch
                on={plugin.on}
                labelledBy="plugin-sheet-switch"
                onToggle={() => onChange({ ...plugin, on: !plugin.on })}
              />
            }
          />
        </List>
      )}
      {status.fix && (
        <p className={styles.fix} role="status">
          {withSwitch ? status.fix : statusLine(status)}
        </p>
      )}
      {plugin.on && (
        <>
          {texts.map((field) => (
            <TextSetup key={field.key} field={field} onSave={(value) => saveText(field, value)} />
          ))}
          {rows.length > 0 && (
            <List variant="ghost" label={PLUGIN_WORDS.setUp(plugin.title)}>
              {rows.map((field) =>
                field.kind === "secret" ? (
                  <ListRow key={field.key} title={field.label} sub={PLUGIN_WORDS.secret} />
                ) : (
                  <CopyRow key={field.key} field={field} waitsFor={waitsFor} />
                ),
              )}
            </List>
          )}
        </>
      )}
    </>
  );
}

function TextSetup({ field, onSave }: { field: PluginField; onSave: (value: string) => void }) {
  const [value, setValue] = useState(field.value ?? "");
  const same = value.trim() === (field.value ?? "");
  return (
    <div className={styles.field}>
      <TextField label={field.label} value={value} onChange={setValue} autoCapitalize="off" />
      <p className={styles.note}>{field.help}</p>
      <SheetActions>
        <Button disabled={same} onClick={() => onSave(value.trim())}>
          {copy.common.save}
        </Button>
      </SheetActions>
    </div>
  );
}

function CopyRow({ field, waitsFor }: { field: PluginField; waitsFor?: string }) {
  const [copied, setCopied] = useState(false);
  const blocked = waitsFor
    ? PLUGIN_WORDS.saveFirst(waitsFor)
    : field.value
      ? undefined
      : PLUGIN_WORDS.noValue;
  function copyValue() {
    setCopied(true);
    toast(PLUGIN_WORDS.copiedToast(field.label));
  }
  return (
    <ListRow
      title={field.label}
      sub={blocked ?? field.help}
      end={
        <Button
          size="sm"
          variant="outlined"
          icon={copied ? CheckIcon : undefined}
          disabled={!!blocked}
          aria-label={`${PLUGIN_WORDS.copy} ${field.label}`}
          onClick={copyValue}
        >
          {copied ? PLUGIN_WORDS.copied : PLUGIN_WORDS.copy}
        </Button>
      }
    />
  );
}
