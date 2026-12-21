import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AudioPlayer, RecordedPlayer } from "@/components/audio-player/audio-player.tsx";
import { copy } from "@/content/index.ts";
import { reply } from "../../shell/shell-setup.tsx";

const WALK = "journal/2026-12-10-1942-walk-with-mika.md";
const LUNCH = "journal/2026-12-11-1205-lunch-with-noor.md";
const PLAY = { name: copy.voice.play };
const PAUSE = { name: copy.voice.pausePlay };

function recording() {
  return reply(200, { type: "audio/webm", audio: btoa("webm opus bytes") });
}

function serve(answers: Record<string, Response | Promise<Response>>) {
  vi.stubGlobal("fetch", async (url: string) => {
    const path = new URL(url, "https://brain.example").searchParams.get("path") ?? "";
    const known = url.startsWith("/api/journal/audio?") && answers[path];
    return known || reply(404, { error: "This entry has no recording." });
  });
}

function heldReply() {
  let send!: (answer: Response) => void;
  const answer = new Promise<Response>((resolve) => {
    send = resolve;
  });
  return { answer, send };
}

function stubSound() {
  const media = HTMLMediaElement.prototype;
  return {
    play: vi.spyOn(media, "play").mockImplementation(async function (this: HTMLMediaElement) {
      this.dispatchEvent(new Event("play"));
    }),
    pause: vi.spyOn(media, "pause").mockImplementation(function (this: HTMLMediaElement) {
      this.dispatchEvent(new Event("pause"));
    }),
    createUrl: vi
      .spyOn(URL, "createObjectURL")
      .mockReturnValueOnce("blob:first")
      .mockReturnValueOnce("blob:second"),
    revokeUrl: vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined),
  };
}

let sound: ReturnType<typeof stubSound>;

async function startPlaying() {
  const user = userEvent.setup();
  const view = render(<AudioPlayer path={WALK} />);
  await user.click(await screen.findByRole("button", PLAY));
  return { ...view, user, audio: sound.play.mock.contexts[0] as HTMLMediaElement };
}

function report(audio: HTMLMediaElement, facts: { currentTime: number; duration: number }) {
  for (const [name, value] of Object.entries(facts))
    Object.defineProperty(audio, name, { value, writable: true, configurable: true });
  act(() => {
    audio.dispatchEvent(new Event("durationchange"));
    audio.dispatchEvent(new Event("timeupdate"));
  });
}

function playedPart(container: HTMLElement) {
  return container
    .querySelector<HTMLElement>("[style*='--played']")
    ?.style.getPropertyValue("--played");
}

beforeEach(() => {
  sound = stubSound();
  serve({ [WALK]: recording(), [LUNCH]: recording() });
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("AudioPlayer", () => {
  it("a tap on Play plays the entry's recording and the button says Pause", async () => {
    const { audio } = await startPlaying();
    expect(audio.src).toBe("blob:first");
    expect(await screen.findByRole("button", PAUSE)).toBeInTheDocument();
  });

  it("a tap while it plays pauses it and the button says Play", async () => {
    const { user } = await startPlaying();
    await user.click(await screen.findByRole("button", PAUSE));
    expect(sound.pause).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", PLAY)).toBeInTheDocument();
  });

  it("a recording the browser cannot play goes back to Play", async () => {
    sound.play.mockImplementation(async function (this: HTMLMediaElement) {
      this.dispatchEvent(new Event("play"));
      throw new DOMException("No supported source", "NotSupportedError");
    });
    await startPlaying();
    expect(await screen.findByRole("button", PLAY)).toBeInTheDocument();
  });

  it("shows the seconds left and the part played", async () => {
    const { audio, container } = await startPlaying();
    report(audio, { currentTime: 18.5, duration: 74 });
    expect(screen.getByRole("region", { name: copy.voice.recordingOf("0:56") })).toBeVisible();
    expect(playedPart(container)).toBe("25%");
  });

  it("shows the seconds played when the recording has no length", async () => {
    const { audio, container } = await startPlaying();
    report(audio, { currentTime: 7.4, duration: Infinity });
    expect(screen.getByText("0:07")).toBeInTheDocument();
    expect(playedPart(container)).toBe("0%");
  });

  it("goes back to Play and to the start at the end", async () => {
    const { audio } = await startPlaying();
    report(audio, { currentTime: 74, duration: 74 });
    act(() => void audio.dispatchEvent(new Event("ended")));
    expect(screen.getByRole("button", PLAY)).toBeInTheDocument();
    expect(screen.getByText("1:14")).toBeInTheDocument();
    expect(audio.currentTime).toBe(0);
  });

  it("an entry with no recording draws nothing, also not what goes under the player", async () => {
    const missing = heldReply();
    serve({ [WALK]: missing.answer });
    const { container } = render(<AudioPlayer path={WALK}>What you said</AudioPlayer>);
    await act(async () => missing.send(reply(404, { error: "This entry has no recording." })));
    expect(container).toBeEmptyDOMElement();
  });

  it("leaving the page stops the sound and frees the URL", async () => {
    const { unmount } = await startPlaying();
    unmount();
    expect(sound.pause).toHaveBeenCalledTimes(1);
    expect(sound.revokeUrl.mock.calls).toEqual([["blob:first"]]);
  });

  it("a new path stops and hides the old recording while the new one loads", async () => {
    const next = heldReply();
    serve({ [WALK]: recording(), [LUNCH]: next.answer });
    const { rerender } = await startPlaying();
    rerender(<AudioPlayer path={LUNCH} />);
    expect(screen.queryByRole("button")).toBeNull();
    expect(sound.pause).toHaveBeenCalledTimes(1);
    expect(sound.revokeUrl.mock.calls).toEqual([["blob:first"]]);
  });

  it("a new path plays its own recording", async () => {
    const { rerender, user } = await startPlaying();
    rerender(<AudioPlayer path={LUNCH} />);
    await user.click(await screen.findByRole("button", PLAY));
    expect((sound.play.mock.contexts[1] as HTMLMediaElement).src).toBe("blob:second");
  });

  it("an answer after you leave makes no URL", async () => {
    const late = heldReply();
    const answer = recording();
    const read = vi.spyOn(answer, "json");
    serve({ [WALK]: late.answer });
    const { unmount } = render(<AudioPlayer path={WALK} />);
    unmount();
    late.send(answer);
    await waitFor(() => expect(read).toHaveBeenCalled());
    await act(async () => {});
    expect(sound.createUrl).not.toHaveBeenCalled();
  });
});

describe("RecordedPlayer", () => {
  const take = new Blob(["webm opus bytes"], { type: "audio/webm" });

  it("counts down from the length it was given when the file has none", async () => {
    const { container } = render(<RecordedPlayer audio={take} seconds={74} onRemove={vi.fn()} />);
    const player = await screen.findByRole("region", { name: copy.voice.recordingOf("1:14") });
    expect([player.textContent, playedPart(container)]).toEqual(["1:14", "0%"]);
  });

  it("shows the part played against the given length", async () => {
    const { container } = render(<RecordedPlayer audio={take} seconds={80} onRemove={vi.fn()} />);
    await userEvent.setup().click(await screen.findByRole("button", PLAY));
    report(sound.play.mock.contexts[0] as HTMLMediaElement, {
      currentTime: 20,
      duration: Infinity,
    });
    expect([
      screen.getByRole("region", { name: copy.voice.recordingOf("1:00") }) !== null,
      playedPart(container),
    ]).toEqual([true, "25%"]);
  });

  it("calls onRemove from the delete button", async () => {
    const onRemove = vi.fn();
    render(<RecordedPlayer audio={take} seconds={5} onRemove={onRemove} />);
    await userEvent
      .setup()
      .click(await screen.findByRole("button", { name: copy.voice.removeAudio }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it("has no delete button when it is only a player", async () => {
    render(<AudioPlayer path={WALK} />);
    await screen.findByRole("button", PLAY);
    expect(screen.queryByRole("button", { name: copy.voice.removeAudio })).toBeNull();
  });
});
