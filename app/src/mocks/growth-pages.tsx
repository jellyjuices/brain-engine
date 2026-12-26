import { useState } from "react";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { longDate } from "@/lib/notes/model.ts";
import { answerMonths, dateWithYear, noteOf, type GrowthLens } from "./growth-data.ts";
import { GrowthPair } from "./growth-pair.tsx";
import { BrainPlace, GlancePlace, MePlace } from "./growth-places.tsx";
import { GROWTH_WORDS } from "./growth-words.ts";

type Page = { name: "brain" | "me" | "glance" | "timeline" } | { name: "lens"; slug: string };

export function GrowthPages({
  lenses,
  hasGlance = false,
}: {
  lenses: GrowthLens[];
  hasGlance?: boolean;
}) {
  const [trail, setTrail] = useState<Page[]>([]);

  function open(next: Page) {
    setTrail([...trail, next]);
  }

  return (
    <>
      <GrowthPage
        page={trail.at(-1) ?? { name: "brain" }}
        lenses={lenses}
        hasGlance={hasGlance}
        onOpen={open}
        onBack={() => setTrail(trail.slice(0, -1))}
      />
      <Toasts />
    </>
  );
}

function GrowthPage({
  page,
  lenses,
  hasGlance,
  onOpen,
  onBack,
}: {
  page: Page;
  lenses: GrowthLens[];
  hasGlance: boolean;
  onOpen: (next: Page) => void;
  onBack: () => void;
}) {
  function openLens(slug: string) {
    onOpen({ name: "lens", slug });
  }

  switch (page.name) {
    case "brain":
      return (
        <BrainPlace lenses={lenses} hasGlance={hasGlance} onMe={() => onOpen({ name: "me" })} />
      );
    case "me":
      return (
        <MePlace
          lenses={lenses}
          hasGlance={hasGlance}
          onBack={onBack}
          onTimeline={() => onOpen({ name: "timeline" })}
          onGlance={() => onOpen({ name: "glance" })}
          onLens={openLens}
        />
      );
    case "glance":
      return <GlancePlace onBack={onBack} />;
    case "timeline":
      return <MeTimeline lenses={lenses} onBack={onBack} onLens={openLens} />;
    case "lens":
      return <LensPage lens={lenses.find((l) => l.slug === page.slug)} onBack={onBack} />;
  }
}

function MeTimeline({
  lenses,
  onBack,
  onLens,
}: {
  lenses: GrowthLens[];
  onBack: () => void;
  onLens: (slug: string) => void;
}) {
  return (
    <>
      <PageHeader
        kicker={copy.notes.folders.me}
        title={copy.ask.timeline}
        sub={GROWTH_WORDS.about}
        onBack={onBack}
      />
      {answerMonths(lenses).map(({ month, label, groups }) => (
        <section key={month}>
          <SectionHeader title={label} count={groups.length} />
          <List>
            {groups.map(({ lens, group }) => (
              <GrowthPair
                key={`${lens.slug}-${group.newest.date}`}
                group={group}
                sub={`${longDate(group.newest.date)} · ${lens.title}`}
                onOpen={() => onLens(lens.slug)}
              />
            ))}
          </List>
        </section>
      ))}
    </>
  );
}

function LensPage({ lens, onBack }: { lens?: GrowthLens; onBack: () => void }) {
  if (!lens) return null;
  return (
    <>
      <PageHeader onBack={onBack} />
      <NoteIntro note={noteOf(lens)} notes={[]} />
      <List>
        {lens.groups.map((group) => (
          <GrowthPair key={group.newest.date} group={group} sub={dateWithYear(group.newest.date)} />
        ))}
      </List>
    </>
  );
}
