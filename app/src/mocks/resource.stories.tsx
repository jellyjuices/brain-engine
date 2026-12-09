import type { Meta, StoryObj } from "@storybook/react-vite";
import type { ReactNode } from "react";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { FoundRow } from "@/components/found-row/found-row.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import { copy } from "@/content/index.ts";
import { MockFrame } from "./resource-mock-frame.tsx";
import { ResourceFlow } from "./resource-mock-flow.tsx";
import { ResourcePage } from "./resource-mock-page.tsx";
import { SPLIT, TEXT, TITLE, TODO_TEXT, found, group } from "./resource-mock-data.ts";

function Inbox({ rows }: { rows: ReactNode }) {
  return (
    <MockFrame>
      <PageHeader title={copy.nav.inbox} onBack={() => {}} />
      <section>
        <SectionHeader title={copy.nav.today} />
        <List>
          <ListRow title="Call the pharmacy about refills" />
          {rows}
        </List>
      </section>
    </MockFrame>
  );
}

const meta = {
  title: "Mocks/Resource",
  parameters: { layout: "fullscreen" },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const A1AddList: Story = {
  name: "A1 + list: Resource row",
  render: () => <ResourceFlow start="list" />,
};
export const A2TitleTextFile: Story = {
  name: "A2 Untitled page: text or a file",
  render: () => <ResourceFlow start="text" />,
};
export const A3TooBig: Story = {
  name: "A3 Too big or empty",
  render: () => <ResourceFlow start="text" text={TEXT.repeat(120)} />,
};
export const A4Ways: Story = {
  name: "A4 What to do with it",
  render: () => <ResourceFlow start="ways" />,
};

export const B1InboxReading: Story = {
  name: "B1 Inbox row: reading",
  render: () => (
    <Inbox rows={<FoundRow found={found("reading", group("split-sleep", "split", "working"))} />} />
  ),
};
export const B2InboxReady: Story = {
  name: "B2 Inbox row: ready to sort",
  render: () => <Inbox rows={<FoundRow found={found("ready", SPLIT)} />} />,
};
export const B3InboxFailed: Story = {
  name: "B3 Inbox row: could not read",
  render: () => (
    <Inbox
      rows={
        <ListRow
          {...kindLook("resource")}
          title={TITLE}
          sub={copy.found.failed}
          onClick={() => {}}
        />
      }
    />
  ),
};
export const B4InboxHelperOff: Story = {
  name: "B4 Inbox row: helper off",
  render: () => <Inbox rows={<FoundRow found={found("waits")} />} />,
};
export const B5InboxTwoAsks: Story = {
  name: "B5 Inbox: two boxes ticked, two rows",
  render: () => (
    <Inbox
      rows={
        <>
          <FoundRow found={found("ready", SPLIT)} />
          <FoundRow found={found("reading", group("enrich-sleep", "enrich", "working"))} />
        </>
      }
    />
  ),
};

export const C1PageWaiting: Story = {
  name: "C1 Page: waits its turn",
  render: () => <ResourcePage state="waiting" />,
};
export const C2PageWorking: Story = {
  name: "C2 Page: finding, tap to stop",
  render: () => <ResourcePage state="working" />,
};
export const C3PageFailed: Story = {
  name: "C3 Page: could not read",
  render: () => <ResourcePage state="failed" />,
};
export const C4PageReady: Story = {
  name: "C4 Page: ready to sort",
  render: () => <ResourcePage state="ready" />,
};

export const D1HelperOffAdd: Story = {
  name: "D1 Helper off: add a to-do by hand",
  render: () => <ResourcePage state="off" />,
};
export const D2AddedByHand: Story = {
  name: "D2 Page after a by-hand add",
  render: () => <ResourcePage state="added" />,
};
export const D3LinksBack: Story = {
  name: "D3 The added to-do links back",
  render: () => (
    <MockFrame>
      <PageHeader title={copy.nav.todos} />
      <section>
        <SectionHeader title={copy.nav.today} />
        <List variant="plain">
          <TodoRow
            title={TODO_TEXT}
            tag="Health"
            from={TITLE}
            markLabels={{ from: "From" }}
            start={<Checkbox label={TODO_TEXT} onCheckedChange={() => {}} />}
          />
        </List>
      </section>
    </MockFrame>
  ),
};
