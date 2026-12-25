import { Button } from "@/components/button/button.tsx";
import { Stepper, type StepState } from "@/components/stepper/stepper.tsx";
import type { MockPlugin } from "./plugins-data.ts";
import { PluginHero } from "./plugins-hero.tsx";
import { PluginStep } from "./plugins-step.tsx";
import { pluginState, setupSteps } from "./plugins-steps.ts";
import { PLUGIN_WORDS } from "./plugins-words.ts";
import { usePageNav } from "./settings-page-nest.tsx";
import type { PluginBox } from "./use-plugins.ts";
import { useWait } from "./use-wait.ts";
import styles from "./plugins-mock.module.css";

interface PluginSetupProps {
  plugin: MockPlugin;
  box: PluginBox;
}

function stepState(step: number, current: number): StepState {
  if (step < current) return "done";
  return step === current ? "busy" : "waiting";
}

function SetupSteps({ plugin, box }: PluginSetupProps) {
  const { name, title } = plugin;
  const { waiting, wait } = useWait();
  const current = box.begun[name] ?? 0;
  const steps = setupSteps(plugin);
  const last = current === steps.length - 1;

  function goOn(key: string, value?: string) {
    const next = value === undefined ? plugin : box.saveValue(plugin, key, value);
    if (last) wait(() => box.connect(next));
    else box.reach(name, current + 1);
  }

  return (
    <Stepper
      label={PLUGIN_WORDS.steps(title)}
      steps={steps.map(({ title: stepTitle, kind, field }, step) => ({
        title: stepTitle,
        state: stepState(step, current),
        detail: step === current && (
          <PluginStep
            kind={kind}
            plugin={plugin}
            field={field}
            last={last}
            busy={waiting}
            onNext={(value) => goOn(field.key, value)}
          />
        ),
      }))}
    />
  );
}

function SetupDone({ now }: { now: string }) {
  const { open } = usePageNav();
  return (
    <>
      <p role="status" className={styles.now}>
        {now}
      </p>
      <Button block size="lg" autoFocus onClick={() => open("plugins")}>
        {PLUGIN_WORDS.done}
      </Button>
    </>
  );
}

export function PluginSetup({ plugin, box }: PluginSetupProps) {
  const connected = pluginState(plugin) === "connected";
  return (
    <div className={styles.detail}>
      <PluginHero plugin={plugin} />
      {connected ? <SetupDone now={plugin.now} /> : <SetupSteps plugin={plugin} box={box} />}
    </div>
  );
}
