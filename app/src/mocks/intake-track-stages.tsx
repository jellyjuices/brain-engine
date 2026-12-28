import { CheckIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { niceDate } from "@/lib/notes/model.ts";
import {
  INTAKE_WORDS,
  nextStage,
  stagesDone,
  type StageSample,
  type TrackSample,
} from "./intake-track-data.ts";
import styles from "./intake-track-mock.module.css";

function stageLine(stage: StageSample): string | undefined {
  if (stage.state === "done" && stage.doneAt) return INTAKE_WORDS.doneOn(niceDate(stage.doneAt));
  if (stage.state === "started") return INTAKE_WORDS.started;
  if (stage.state === "skipped") return INTAKE_WORDS.skipped;
  return undefined;
}

export function TrackStages({
  sample,
  variant,
}: {
  sample: TrackSample;
  variant: "ghost" | "outlined";
}) {
  const next = nextStage(sample);
  const { other } = sample;
  const otherDone = sample.tracksDone.includes(other.track);
  const done = stagesDone(sample);
  const total = sample.stages.length;
  return (
    <>
      <div className={styles.progress}>
        <p className={styles.note}>{INTAKE_WORDS.doneCount(done, total)}</p>
        <ProgressBar
          size="step"
          label={INTAKE_WORDS.tracks[sample.track]}
          done={done}
          total={total}
        />
        <p className={styles.note}>{INTAKE_WORDS.where}</p>
      </div>
      <List variant={variant} label={INTAKE_WORDS.stages}>
        {sample.stages.map((stage) => (
          <ListRow
            key={stage.key}
            title={stage.name}
            sub={stageLine(stage)}
            mark={stage === next ? INTAKE_WORDS.next : undefined}
            end={stage.state === "done" ? <Icon icon={CheckIcon} /> : undefined}
          />
        ))}
      </List>
      <SectionHeader title={INTAKE_WORDS.otherTrack} />
      <List variant={variant} label={INTAKE_WORDS.otherTrack}>
        <ListRow
          title={INTAKE_WORDS.tracks[other.track]}
          sub={otherDone ? INTAKE_WORDS.trackDone : INTAKE_WORDS.doneCount(other.done, other.total)}
          end={otherDone ? <Icon icon={CheckIcon} /> : undefined}
        />
      </List>
    </>
  );
}
