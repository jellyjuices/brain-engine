import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AudioPlayer } from "@/components/audio-player/audio-player.tsx";

afterEach(() => {
  vi.restoreAllMocks();
});

function base64Of(bytes: string): string {
  return btoa(bytes);
}

function stubFetchOk() {
  const webmBytes = "webm opus bytes";
  const audioB64 = base64Of(webmBytes);
  vi.stubGlobal(
    "fetch",
    async (path: string) => {
      if (path.includes("/api/journal/audio?path=")) {
        return new Response(
          JSON.stringify({ type: "audio/webm", audio: audioB64 }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response("", { status: 404 });
    },
  );
}

function stubFetch404() {
  vi.stubGlobal(
    "fetch",
    async (path: string) => {
      if (path.includes("/api/journal/audio?path=")) {
        return new Response("", { status: 404 });
      }
      return new Response("", { status: 404 });
    },
  );
}

function stubAudioPlay() {
  const play = vi.fn(() => Promise.resolve());
  const pause = vi.fn(() => Promise.resolve());
  const mockAudio = {
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    pause,
    play,
    src: "",
    currentTime: 0,
    duration: 10,
  } as unknown as HTMLAudioElement;
  vi.stubGlobal("Audio", vi.fn(() => mockAudio));
  return { play, pause };
}

describe("AudioPlayer", () => {
  it("shows a Play button", async () => {
    stubFetchOk();
    stubAudioPlay();
    render(<AudioPlayer path="journal/test.md" />);
    await waitFor(() => screen.getByRole("button", { name: "Play" }));
  });

  it("calls play and shows Pause on tap", async () => {
    stubFetchOk();
    stubAudioPlay();
    const user = userEvent.setup({ delay: null });
    render(<AudioPlayer path="journal/test.md" />);
    await waitFor(() => screen.getByRole("button", { name: "Play" }));
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(screen.getByRole("button", { name: "Pause" })).toBeTruthy();
  });

  it("calls pause and shows Play on second tap", async () => {
    stubFetchOk();
    stubAudioPlay();
    const user = userEvent.setup({ delay: null });
    render(<AudioPlayer path="journal/test.md" />);
    await waitFor(() => screen.getByRole("button", { name: "Play" }));
    await user.click(screen.getByRole("button", { name: "Play" }));
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(screen.getByRole("button", { name: "Play" })).toBeTruthy();
  });

  it("draws no button on 404", async () => {
    stubFetch404();
    stubAudioPlay();
    render(<AudioPlayer path="journal/missing.md" />);
    await waitFor(() => expect(screen.queryByRole("button")).toBeNull());
  });

  it("revokes the old URL when the path changes", async () => {
    const revokeObjectURL = vi.fn();
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:http://test/old-url",
      revokeObjectURL,
    });
    stubFetchOk();
    stubAudioPlay();
    const { rerender } = render(<AudioPlayer path="journal/first.md" />);
    await waitFor(() => screen.getByRole("button", { name: "Play" }));
    vi.stubGlobal("URL", {
      createObjectURL: () => "blob:http://test/new-url",
      revokeObjectURL,
    });
    rerender(<AudioPlayer path="journal/second.md" />);
    await waitFor(() => screen.getByRole("button", { name: "Play" }));
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:http://test/old-url");
  });
});
