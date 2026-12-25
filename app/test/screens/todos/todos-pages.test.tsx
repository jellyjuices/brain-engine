import "fake-indexeddb/auto";
import {
  act,
  cleanup,
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { TODO_VIEW_TABS } from "@/lib/notes/todo-views.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { TodosScreen } from "@/screens/todos/todos.tsx";
import { copy } from "@/content/index.ts";
import styles from "@/screens/todos/todos.module.css";
import { fixture, NOW, unlockTestVault } from "../../helpers.ts";

const AT_REST = "translateX(calc(-33.3333% + 0px))";
const AT_NEXT = "translateX(calc(-66.6667% + 0px))";
const [TODAY, SOON, NO_DATE] = TODO_VIEW_TABS.map((tab) => tab.label);
const LAST = TODO_VIEW_TABS.at(-1)!.label;

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${NOW}T09:00:00`));
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  await clearStore();
  await putNotes(fixture());
});

afterEach(() => {
  cleanup();
  clearToasts();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function draw() {
  const { container } = render(
    <>
      <TodosScreen />
      <Toasts />
    </>,
  );
  await screen.findByRole("region", { name: copy.today.overdue });
  return {
    title: screen.getByRole("heading", { name: copy.todos.title }),
    track: () => container.querySelector<HTMLElement>(`.${styles.track}`)!,
  };
}

function point(dx: number) {
  return { button: 0, isPrimary: true, pointerId: 1, clientX: 200 + dx, clientY: 200 };
}

function dragBy(target: HTMLElement, dx: number) {
  fireEvent.pointerDown(target, point(0));
  fireEvent.pointerMove(target, point(dx));
}

function swipeBy(target: HTMLElement, dx: number) {
  dragBy(target, dx);
  fireEvent.pointerUp(target, point(dx));
}

function endSlide(track: HTMLElement) {
  const end = createEvent.transitionEnd(track);
  fireEvent(track, Object.assign(end, { propertyName: "transform" }));
}

function selectedTab() {
  return screen.getByRole("tab", { selected: true }).textContent;
}

function waitPastSlide() {
  act(() => vi.advanceTimersByTime(1000));
}

function reduceMotion() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === "(prefers-reduced-motion: reduce)",
    media: query,
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  }));
}

describe("To-do pages", () => {
  it("a drag moves the track and shows the next view beside this one, out of reach", async () => {
    const { title, track } = await draw();
    dragBy(title, -80);
    expect(track().style.transform).toBe("translateX(calc(-33.3333% + -80px))");
    expect(track()).toHaveClass(styles.isDragging!);
    const beside = screen.getByRole("button", { name: "Buy a sample item", hidden: true });
    expect(beside.closest("[inert]")).toHaveAttribute("aria-hidden", "true");
  });

  it("a swipe slides to the next view, and the tab changes when the slide ends", async () => {
    const { title, track } = await draw();
    swipeBy(title, -100);
    expect(track().style.transform).toBe(AT_NEXT);
    expect(selectedTab()).toBe(TODAY);
    endSlide(track());
    expect(selectedTab()).toBe(SOON);
    expect(track().style.transform).toBe(AT_REST);
  });

  it("a short drag goes back to the same view", async () => {
    const { title, track } = await draw();
    swipeBy(title, -30);
    expect(track().style.transform).toBe(AT_REST);
    expect(selectedTab()).toBe(TODAY);
  });

  it("a drag past the first view moves the track a little and stays", async () => {
    const { title, track } = await draw();
    dragBy(title, 100);
    expect(track().style.transform).toBe("translateX(calc(-33.3333% + 30px))");
    fireEvent.pointerUp(title, point(100));
    expect(track().style.transform).toBe(AT_REST);
    expect(selectedTab()).toBe(TODAY);
  });

  it("with reduced motion a swipe selects the next tab at once", async () => {
    reduceMotion();
    const { title, track } = await draw();
    swipeBy(title, -100);
    expect(selectedTab()).toBe(SOON);
    expect(track().style.transform).toBe(AT_REST);
  });

  it("with reduced motion a short drag hides the next view at once", async () => {
    reduceMotion();
    const { title } = await draw();
    swipeBy(title, -30);
    expect(screen.queryByText("Buy a sample item")).toBeNull();
  });

  it("a swipe on a to-do row leaves the page still", async () => {
    const { track } = await draw();
    const late = screen.getByRole("region", { name: copy.today.overdue });
    swipeBy(within(late).getByRole("button", { name: "Follow up on the report" }), -100);
    expect(track().style.transform).toBe(AT_REST);
    expect(selectedTab()).toBe(TODAY);
  });

  it("a page beside Today offers the to-dos with no date", async () => {
    const { title } = await draw();
    await userEvent.click(screen.getByRole("tab", { name: SOON }));
    dragBy(title, 80);
    expect(screen.getByText(copy.todos.moreNoDate(1))).toBeInTheDocument();
  });
});

describe("To-do pages when a slide is cut short", () => {
  it("the view changes when the slide never reports its end", async () => {
    const { title, track } = await draw();
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"], now: Date.now() });
    swipeBy(title, -100);
    waitPastSlide();
    expect(selectedTab()).toBe(SOON);
    expect(track().style.transform).toBe(AT_REST);
  });

  it("a release back at the start hides the next view", async () => {
    const { title } = await draw();
    vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"], now: Date.now() });
    dragBy(title, -80);
    fireEvent.pointerMove(title, point(0));
    fireEvent.pointerUp(title, point(0));
    waitPastSlide();
    expect(screen.queryByText("Buy a sample item")).toBeNull();
  });

  it("a cancelled drag goes back to the same view", async () => {
    const { title, track } = await draw();
    dragBy(title, -100);
    fireEvent.pointerCancel(title, point(-100));
    endSlide(track());
    expect(track().style.transform).toBe(AT_REST);
    expect(selectedTab()).toBe(TODAY);
    expect(screen.queryByText("Buy a sample item")).toBeNull();
  });

  it("a tap on a tab during a slide wins", async () => {
    const { title, track } = await draw();
    swipeBy(title, -100);
    await userEvent.click(screen.getByRole("tab", { name: LAST }));
    expect(selectedTab()).toBe(LAST);
    expect(track().style.transform).toBe(AT_REST);
  });

  it("a new drag during a slide starts from the view it was going to", async () => {
    const { title, track } = await draw();
    swipeBy(title, -100);
    dragBy(title, -40);
    expect(selectedTab()).toBe(SOON);
    expect(track().style.transform).toBe("translateX(calc(-33.3333% + -40px))");
  });

  it("a second swipe during a slide goes one view further", async () => {
    const { title, track } = await draw();
    swipeBy(title, -100);
    swipeBy(title, -100);
    endSlide(track());
    expect(selectedTab()).toBe(NO_DATE);
  });
});
