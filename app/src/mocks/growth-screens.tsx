import { useState, type ReactNode } from "react";
import { ClockCounterClockwiseIcon } from "@phosphor-icons/react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TimelineEntry } from "@/components/timeline-entry/timeline-entry.tsx";
import { typeLook } from "@/lib/notes/kinds.ts";
import { copy } from "@/content/index.ts";
import {
  changedPairs,
  fullDate,
  GROWTH_WORDS,
  lensLines,
  type ChangedPair,
  type GrowthLine,
  type GrowthScenario,
  type LensName,
} from "./growth-data.ts";
import styles from "./growth-mock.module.css";

type PairLook = "two-lines" | "before";
type Place = "growth" | "profile" | LensName;

export function GrowthMock({
  scenario,
  look,
  start,
}: {
  scenario: GrowthScenario;
  look: PairLook;
  start: Place;
}) {
  const [place, setPlace] = useState(start);
  if (place === "profile") return <ProfileNote onOpen={setPlace} />;
  if (place === "growth")
    return (
      <>
        <PageHeader title={GROWTH_WORDS.title} onBack={() => setPlace("profile")} />
        <GrowthLoad scenario={scenario}>
          <GrowthView empty={scenario === "empty"} look={look} onOpen={setPlace} />
        </GrowthLoad>
      </>
    );
  return (
    <>
      <PageHeader
        kicker={GROWTH_WORDS.me}
        title={GROWTH_WORDS.lenses[place]}
        onBack={() => setPlace("profile")}
      />
      <GrowthLoad scenario={scenario}>
        <LensNote lens={place} withLater={scenario !== "empty"} />
      </GrowthLoad>
    </>
  );
}

function GrowthLoad({ scenario, children }: { scenario: GrowthScenario; children: ReactNode }) {
  const [failed, setFailed] = useState(scenario === "error");
  if (scenario === "loading") return <EmptyState kind="loading" />;
  if (failed) return <EmptyState kind="error" onRetry={() => setFailed(false)} />;
  return (
    <>
      {scenario === "offline" && (
        <p className={styles.note} role="status">
          {copy.states.offlineWithCopy(GROWTH_WORDS.lastSync)}
        </p>
      )}
      {children}
    </>
  );
}

function ProfileNote({ onOpen }: { onOpen: (place: Place) => void }) {
  const lenses: LensName[] = ["values", "mindset", "now"];
  return (
    <>
      <PageHeader kicker={GROWTH_WORDS.me} title={GROWTH_WORDS.profile} onBack={() => {}} />
      <List label={GROWTH_WORDS.title}>
        <ListRow
          icon={ClockCounterClockwiseIcon}
          title={GROWTH_WORDS.title}
          sub={GROWTH_WORDS.hint}
          chevron
          onClick={() => onOpen("growth")}
        />
      </List>
      <SectionHeader title={GROWTH_WORDS.profileLines} />
      <p>{GROWTH_WORDS.profileText}</p>
      <List label={GROWTH_WORDS.me}>
        {lenses.map((lens) => (
          <ListRow
            key={lens}
            {...typeLook("Lens")}
            title={GROWTH_WORDS.lenses[lens]}
            chevron
            onClick={() => onOpen(lens)}
          />
        ))}
      </List>
    </>
  );
}

function GrowthView({
  empty,
  look,
  onOpen,
}: {
  empty: boolean;
  look: PairLook;
  onOpen: (lens: LensName) => void;
}) {
  if (empty) return <EmptyState title={GROWTH_WORDS.emptyTitle} body={GROWTH_WORDS.emptyBody} />;
  return (
    <List label={GROWTH_WORDS.title}>
      {changedPairs().map((pair) =>
        look === "before" ? (
          <BeforePair key={pair.id} pair={pair} onOpen={() => onOpen(pair.lens)} />
        ) : (
          <TwoLinePair key={pair.id} pair={pair} onOpen={() => onOpen(pair.lens)} />
        ),
      )}
    </List>
  );
}

interface PairProps {
  pair: ChangedPair;
  onOpen: () => void;
}

function TwoLinePair({ pair, onOpen }: PairProps) {
  return (
    <div className={styles.pair}>
      <AnswerEntry line={pair.before} about={GROWTH_WORDS.lenses[pair.lens]} onOpen={onOpen} />
      <div className={styles.later}>
        <AnswerEntry line={pair.now} onOpen={onOpen} />
      </div>
    </div>
  );
}

function BeforePair({ pair, onOpen }: PairProps) {
  return (
    <AnswerEntry
      line={pair.now}
      about={GROWTH_WORDS.lenses[pair.lens]}
      before={GROWTH_WORDS.before(fullDate(pair.before.date), pair.before.text)}
      onOpen={onOpen}
    />
  );
}

function AnswerEntry({
  line,
  ...rest
}: {
  line: GrowthLine;
  about?: string;
  before?: string;
  onOpen?: () => void;
}) {
  return (
    <TimelineEntry
      date={line.date}
      dateLabel={fullDate(line.date)}
      kind={GROWTH_WORDS.states[line.state]}
      text={line.text}
      quote
      {...rest}
    />
  );
}

function LensNote({ lens, withLater }: { lens: LensName; withLater: boolean }) {
  return (
    <>
      <SectionHeader title={GROWTH_WORDS.profileLines} />
      <List variant="plain" label={GROWTH_WORDS.lenses[lens]}>
        {lensLines(lens, withLater).map(({ id, lines: [first, ...later] }) => (
          <div key={id}>
            <AnswerEntry line={first} />
            {later.map((line) => (
              <div key={line.date} className={styles.later}>
                <AnswerEntry line={line} />
              </div>
            ))}
          </div>
        ))}
      </List>
    </>
  );
}
