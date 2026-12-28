import { CheckIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { Icon } from "@/components/icon/icon.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { Panel } from "@/components/panel/panel.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { ONLINE_STEPS, ONLINE_TITLE, type OnlineScenario } from "./online-data.ts";
import { OnlineStepBody } from "./online-step-body.tsx";
import { useOnline } from "./use-online.ts";
import styles from "./setup-mock.module.css";

export function OnlineChecklist({
  scenario,
  onFinish,
  onSkip,
}: {
  scenario: OnlineScenario;
  onFinish: () => void;
  onSkip: () => void;
}) {
  const online = useOnline(scenario, onFinish);
  const { step, action } = online;
  return (
    <>
      <PageHeader
        title={ONLINE_TITLE}
        action={
          <Button variant="ghost" size="sm" onClick={onSkip}>
            Not now
          </Button>
        }
      />
      {ONLINE_STEPS.map(({ question, hint }, index) => (
        <section key={question}>
          <SectionHeader
            title={`${index + 1}. ${question}`}
            action={
              index < step ? <Icon icon={CheckIcon} /> : index > step ? <span>Waiting</span> : null
            }
          />
          {index === step && (
            <Panel label={question}>
              <p className={styles.note}>{hint}</p>
              <OnlineStepBody step={step} online={online} scenario={scenario} />
              <Button block disabled={action.disabled} busy={action.busy} onClick={action.go}>
                {action.label}
              </Button>
            </Panel>
          )}
        </section>
      ))}
    </>
  );
}
