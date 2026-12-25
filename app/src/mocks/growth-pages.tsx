import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { NoteIntro } from "@/components/facts/note-intro.tsx";
import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { Toasts } from "@/components/toast/toasts.tsx";
import { copy } from "@/content/index.ts";
import { changedPairs, noteOf, type GrowthLens } from "./growth-data.ts";
import { GrowthPair } from "./growth-pair.tsx";
import { BrainPlace, GlancePlace, MePlace } from "./growth-places.tsx";
import { GROWTH_WORDS } from "./growth-words.ts";

type Page = { name: "brain" | "me" | "glance" | "view" } | { name: "lens"; slug: string };

export function GrowthPages({
  lenses,
  hasGlance = true,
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
          onView={() => onOpen({ name: "view" })}
          onGlance={() => onOpen({ name: "glance" })}
          onLens={openLens}
        />
      );
    case "glance":
      return <GlancePlace onBack={onBack} />;
    case "view":
      return <ThenAndNow lenses={lenses} onBack={onBack} onLens={openLens} />;
    case "lens":
      return <LensPage lens={lenses.find((l) => l.slug === page.slug)} onBack={onBack} />;
  }
}

function ThenAndNow({
  lenses,
  onBack,
  onLens,
}: {
  lenses: GrowthLens[];
  onBack: () => void;
  onLens: (slug: string) => void;
}) {
  const pairs = changedPairs(lenses);
  return (
    <>
      <PageHeader
        kicker={copy.notes.folders.me}
        title={GROWTH_WORDS.view}
        sub={GROWTH_WORDS.viewSub}
        onBack={onBack}
        wrap
      />
      {pairs.length === 0 ? (
        <EmptyState title={GROWTH_WORDS.noPairs} body={GROWTH_WORDS.noPairsBody} />
      ) : (
        <List>
          {pairs.map(({ lens, line, later }) => (
            <GrowthPair
              key={`${lens.slug}-${later.date}`}
              line={line}
              later={[later]}
              about={lens.title}
              onOpen={() => onLens(lens.slug)}
            />
          ))}
        </List>
      )}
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
        {lens.lines.map((line) => (
          <GrowthPair key={line.date} line={line} later={line.later} />
        ))}
      </List>
    </>
  );
}
