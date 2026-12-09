import type { Meta, StoryObj } from "@storybook/react-vite";
import { useEffect, useRef, useState } from "react";
import { HourglassMediumIcon, MicrophoneIcon, RecordIcon, StopIcon } from "@phosphor-icons/react";
import { AddExpandButton } from "@/components/add-panel/add-expand-button.tsx";
import { AddToolbarButton } from "@/components/add-panel/add-toolbar-button.tsx";
import dateChip from "@/components/add-panel/date-chip.module.css";
import { Chip } from "@/components/chip/chip.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { niceDate } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { AddFrame } from "./add-frame.tsx";

type State = "rest" | "recording" | "working" | "fix";

const NOW = "2026-12-09";
const SAID =
  "The Northwind call went well. Send them the new quote by Friday and ask Sam about the logo files.";
const WORDS = {
  speak: "Speak",
  stop: "Stop",
  listening: "Speak now",
  working: "Making text",
};

function clock(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

function none() {}

function VoiceAdd({ voice }: { voice: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>("rest");
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (state === "recording") {
      const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
      return () => clearInterval(timer);
    }
    if (state === "working") {
      const timer = setTimeout(() => {
        if (box.current) box.current.textContent = SAID;
        box.current?.focus();
        setState("fix");
      }, 1800);
      return () => clearTimeout(timer);
    }
  }, [state]);

  function onMic() {
    if (state === "recording") setState("working");
    else if (state !== "working") {
      if (box.current) box.current.textContent = "";
      setSeconds(0);
      setState("recording");
    }
  }
  function onAdd() {
    if (!box.current?.textContent) return;
    box.current.textContent = "";
    setState("rest");
    toast(copy.toast.journalSaved(niceDate(NOW)));
  }

  const live = state === "recording" || state === "working";
  const drawer = live && (
    <div className={dateChip.dateChip}>
      <Chip
        variant="accent"
        icon={state === "recording" ? RecordIcon : HourglassMediumIcon}
        label={state === "recording" ? clock(seconds) : WORDS.working}
      />
    </div>
  );
  const hints: Record<State, string | undefined> = {
    rest: undefined,
    recording: WORDS.listening,
    working: WORDS.working,
    fix: undefined,
  };
  const mic = voice && (
    <AddToolbarButton
      icon={state === "recording" ? StopIcon : MicrophoneIcon}
      label={state === "recording" ? WORDS.stop : WORDS.speak}
      pressed={live}
      onClick={onMic}
    />
  );
  return (
    <>
      <AddFrame
        kind="journal"
        box={box}
        hint={hints[state]}
        drawer={drawer}
        end={
          <>
            {mic}
            <AddExpandButton full={false} onToggle={none} />
          </>
        }
        onAdd={onAdd}
      />
      <Toasts />
    </>
  );
}

const meta = {
  title: "Mocks/Voice",
  component: VoiceAdd,
  parameters: { layout: "fullscreen" },
  args: { voice: true },
  argTypes: { voice: { name: "Voice is set up", control: "boolean" } },
} satisfies Meta<typeof VoiceAdd>;

export default meta;
type Story = StoryObj<typeof meta>;

export const A1MicInJournal: Story = { name: "A1 Mic in the journal tool bar" };
