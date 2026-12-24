import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { niceDate } from "@/lib/notes/model.ts";
import { TRACK_WORDS, type MockStage, type MockStatus } from "./intake-track-data.ts";
import styles from "./intake-track-mock.module.css";

export function doneCount(status: MockStatus) {
  return status.stages.filter((s) => s.state === "done").length;
}

function stageSub(stage: MockStage) {
  return stage.doneAt ? TRACK_WORDS.done(niceDate(stage.doneAt)) : TRACK_WORDS.state[stage.state];
}

export function TrackStages({ status }: { status: MockStatus }) {
  const name = TRACK_WORDS.track[status.track];
  const done = doneCount(status);
  const total = status.stages.length;
  return (
    <div className={styles.sheetBody}>
      <SheetHead title={name} context={TRACK_WORDS.count(done, total)} />
      <ProgressBar label={TRACK_WORDS.count(done, total)} done={done} total={total} />
      <List variant="ghost" label={TRACK_WORDS.stages}>
        {status.stages.map((stage) => (
          <ListRow
            key={stage.key}
            title={stage.name}
            sub={stageSub(stage)}
            mark={stage.key === status.next?.key ? TRACK_WORDS.next : undefined}
          />
        ))}
      </List>
      <SectionHeader title={TRACK_WORDS.otherTrack} as="h3" />
      <List variant="ghost">
        <ListRow
          title={TRACK_WORDS.track[status.other.track]}
          sub={TRACK_WORDS.count(status.other.done, status.other.total)}
        />
      </List>
      <p className={styles.quiet}>{TRACK_WORDS.switch}</p>
    </div>
  );
}
