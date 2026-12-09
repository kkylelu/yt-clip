import { act, cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { useClipPlayer, type ClipPlayer } from "@/hooks/use-clip-player";

type PlayerEvents = {
  onReady?: () => void;
  onStateChange?: (event: { data: number }) => void;
  onPlaybackRateChange?: (event: { data: number }) => void;
  onError?: (event: { data: number }) => void;
};

/** Models a mobile player that resets to 1× at playback and ignores a too-early rate write. */
class FakePlayer {
  static latest: FakePlayer | null = null;
  private rate = 1;
  private acceptsRate = true;
  readonly events: PlayerEvents;
  readonly loads: unknown[] = [];
  readonly cues: unknown[] = [];

  constructor(_element: HTMLElement, options: { events: PlayerEvents }) {
    this.events = options.events;
    FakePlayer.latest = this;
  }

  destroy(): void {}
  getCurrentTime(): number {
    return 133;
  }
  getDuration(): number {
    return 300;
  }
  getPlaybackRate(): number {
    return this.rate;
  }
  getAvailablePlaybackRates(): number[] {
    return [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  }
  setPlaybackRate(rate: number): void {
    if (!this.acceptsRate) return;
    this.rate = rate;
    this.events.onPlaybackRateChange?.({ data: rate });
  }
  loadVideoById(request: unknown): void {
    this.loads.push(request);
    this.rate = 1;
  }
  cueVideoById(request: unknown): void {
    this.cues.push(request);
  }

  play(): void {
    this.rate = 1;
    this.events.onPlaybackRateChange?.({ data: 1 });
    this.acceptsRate = false;
    this.events.onStateChange?.({ data: 1 });
    window.setTimeout(() => {
      this.acceptsRate = true;
    }, 20);
  }
}

let player: ClipPlayer | null = null;

function Harness({ videoId = "dQw4w9WgXcQ" }: { videoId?: string }) {
  player = useClipPlayer({ videoId, start: 133, end: 163, rate: 1.5 });
  return <div ref={player.hostRef} />;
}

afterEach(() => {
  cleanup();
  player = null;
  FakePlayer.latest = null;
  delete window.YT;
});

describe("useClipPlayer playback speed", () => {
  it("never mounts an iframe for an invalid video ID", () => {
    window.YT = { Player: FakePlayer };
    const view = render(<Harness videoId="../../evil.test" />);
    expect(view.container.querySelector("iframe")).toBeNull();
    expect(FakePlayer.latest).toBeNull();
  });

  it("does not autoplay and re-cues the full 2:13–2:43 range when ended", async () => {
    window.YT = { Player: FakePlayer };
    render(<Harness />);
    await waitFor(() => expect(FakePlayer.latest).not.toBeNull());
    act(() => FakePlayer.latest?.events.onReady?.());
    expect(FakePlayer.latest?.loads).toEqual([]);
    expect(player?.hasPlayed).toBe(false);
    act(() => FakePlayer.latest?.events.onStateChange?.({ data: 0 }));
    expect(FakePlayer.latest?.cues).toEqual([
      { videoId: "dQw4w9WgXcQ", startSeconds: 133, endSeconds: 163 },
    ]);
  });

  it("rejects invalid direct playback ranges", async () => {
    window.YT = { Player: FakePlayer };
    render(<Harness />);
    await waitFor(() => expect(FakePlayer.latest).not.toBeNull());
    act(() => FakePlayer.latest?.events.onReady?.());
    expect(player?.playClip(NaN, 163)).toBe(false);
    expect(player?.playClip(133, Infinity)).toBe(false);
    expect(player?.playClip(163, 133)).toBe(false);
    expect(FakePlayer.latest?.loads).toEqual([]);
  });

  it("applies the shared 1.5× preference after playback starts and reports the real rate", async () => {
    window.YT = { Player: FakePlayer };
    render(<Harness />);

    await waitFor(() => expect(FakePlayer.latest).not.toBeNull());
    act(() => {
      FakePlayer.latest?.events.onReady?.();
      FakePlayer.latest?.events.onStateChange?.({ data: 5 });
    });
    await waitFor(() => expect(player?.status).toBe("ready"));

    act(() => FakePlayer.latest?.play());

    await waitFor(() => expect(player?.actualRate).toBe(1.5), { timeout: 1_500 });
    expect(player?.hasPlayed).toBe(true);
  });

  it("lets the recipient deliberately request the preferred speed again", async () => {
    window.YT = { Player: FakePlayer };
    render(<Harness />);

    await waitFor(() => expect(FakePlayer.latest).not.toBeNull());
    act(() => {
      FakePlayer.latest?.events.onReady?.();
      FakePlayer.latest?.events.onStateChange?.({ data: 5 });
    });
    await waitFor(() => expect(player?.actualRate).toBe(1.5));

    act(() => FakePlayer.latest?.setPlaybackRate(1));
    expect(player?.actualRate).toBe(1);
    act(() => expect(player?.applyPreferredRate()).toBe(true));

    expect(player?.actualRate).toBe(1.5);
  });

  it("plays from a dragged position with the end kept, or open when no end is set", async () => {
    window.YT = { Player: FakePlayer };
    render(<Harness />);

    await waitFor(() => expect(FakePlayer.latest).not.toBeNull());
    act(() => FakePlayer.latest?.events.onReady?.());
    await waitFor(() => expect(player?.status).toBe("ready"));

    act(() => expect(player?.playClip(140, 163)).toBe(true));
    act(() => expect(player?.playClip(140, null)).toBe(true));

    expect(FakePlayer.latest?.loads).toEqual([
      { videoId: "dQw4w9WgXcQ", startSeconds: 140, endSeconds: 163 },
      { videoId: "dQw4w9WgXcQ", startSeconds: 140 },
    ]);
  });
});
