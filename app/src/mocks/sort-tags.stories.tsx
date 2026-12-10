import type { Meta, StoryObj } from "@storybook/react-vite";
import { List } from "@/components/list/list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import type { CheckItem, PlaceTag } from "@/lib/notes/found-check.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import { FoundItem } from "@/screens/check/found-item.tsx";
import { copy } from "@/content/index.ts";

const tag = (type: string, tint?: string): PlaceTag => ({ look: typeLook(type), tint });

const item = (kind: CheckItem["kind"], text: string, place: string, t: PlaceTag, fresh = false) =>
  ({
    id: text,
    kind,
    text,
    place,
    tag: t,
    fresh,
    check: false,
    kept: true,
    from: text,
  }) satisfies CheckItem;

const TODOS = [
  item("todo", "Call the bank about the mortgage", "Money", tag("Area", "money")),
  item("todo", "Book the dentist", "Sam", tag("Person", "relationships")),
  item("todo", "Pack the kitchen boxes", "Moving out", tag("Project", "home")),
  item("todo", "Read the lease again", "Lease", tag("Thing")),
  item("todo", "Finish chapter 4 of the dragon story", "Fanfiction", tag("Project"), true),
];

const NOTES = [
  item("note", "I tend to be pretty hard on myself", "Mindset", tag("Topic"), true),
  item("fact", "The river path is lit until 9", "Riverside Park", tag("Place", "health")),
];

function none() {}

function SortTags() {
  return (
    <>
      <section>
        <SectionHeader title={copy.found.sections.todo} count={TODOS.length} as="h3" />
        <List variant="plain">
          {TODOS.map((t) => (
            <FoundItem key={t.id} item={t} onMove={none} />
          ))}
        </List>
      </section>
      <section>
        <SectionHeader title={copy.found.sections.note} count={NOTES.length} as="h3" />
        <List variant="plain">
          {NOTES.map((n) => (
            <FoundItem key={n.id} item={n} onMove={none} />
          ))}
        </List>
      </section>
    </>
  );
}

const meta = {
  title: "Mocks/Sort tags",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const A1SubjectTags: Story = {
  name: "A1 Subject tags: kind icon, area colour or grey",
  render: () => <SortTags />,
};
