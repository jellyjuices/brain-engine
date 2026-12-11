import type { Meta, StoryObj } from "@storybook/react-vite";
import { MockApp } from "./ask-mock-app.tsx";
import { line, QUESTION } from "./ask-mock-data.ts";

const meta = { title: "Mocks/Ask", parameters: { layout: "padded" } } satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

const ASKED = { text: "When is Sam's party?" };

export const A1PlainSearch: Story = {
  render: () => <MockApp start="find" find={{ q: "passport", helper: true }} />,
};
export const A2QuestionAutoAnswer: Story = {
  render: () => <MockApp start="find" find={{ q: QUESTION, helper: true, start: "working" }} />,
};
export const A3AnswerReady: Story = {
  render: () => <MockApp start="find" find={{ q: QUESTION, helper: true, start: "answer" }} />,
};
export const A4HelperOff: Story = {
  render: () => <MockApp start="find" find={{ q: QUESTION, helper: false }} />,
};
export const A5AnswerFailed: Story = {
  render: () => <MockApp start="find" find={{ q: QUESTION, helper: true, start: "failed" }} />,
};
export const A6QuestionNoMark: Story = {
  render: () => (
    <MockApp start="find" find={{ q: "when is Sam's party", helper: true, start: "answer" }} />
  ),
};
export const B1AskEmpty: Story = { render: () => <MockApp start="ask" /> };
export const B2AskWorking: Story = {
  render: () => <MockApp start="ask" ask={{ ...ASKED, start: "working" }} />,
};
export const B3AskAnswer: Story = {
  render: () => <MockApp start="ask" ask={{ ...ASKED, start: "answer" }} />,
};
export const B4AskNoAnswer: Story = {
  render: () => (
    <MockApp start="ask" ask={{ text: "What is Sam's shoe size?", start: "none", done: "none" }} />
  ),
};
export const B5AskFailed: Story = {
  render: () => <MockApp start="ask" ask={{ ...ASKED, start: "failed" }} />,
};
export const B6HelperOffBackToFind: Story = {
  render: () => <MockApp start="ask" ask={{ start: "off" }} />,
};
export const C1FindHeader: Story = { render: () => <MockApp start="find" /> };
export const C2BrainHeader: Story = { render: () => <MockApp start="brain" /> };
export const D1FromPersonPage: Story = { render: () => <MockApp start="person" /> };
export const D2FromFind: Story = {
  render: () => <MockApp start="find" find={{ q: "Sam", helper: true }} />,
};
export const D3Timeline: Story = { render: () => <MockApp start="timeline" /> };
export const D4EditOrDeleteSheet: Story = {
  render: () => <MockApp start="timeline" timeline={{ step: "sheet" }} />,
};
export const D5AddFromTimeline: Story = {
  render: () => <MockApp start="timeline" timeline={{ step: "add" }} />,
};
export const D6AfterTheAdd: Story = {
  render: () => (
    <MockApp
      start="timeline"
      timeline={{ extra: [line("2026-12-09", "Sam eats fish again, not meat.", "You")] }}
    />
  ),
};
export const D7TimelineEmpty: Story = {
  render: () => <MockApp start="timeline" timeline={{ empty: true }} />,
};
