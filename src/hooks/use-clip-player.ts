import { useCallback, useEffect, useRef, useState } from "react";
import { isValidVideoId } from "@/lib/clip";

// Minimal typing for the official YouTube IFrame Player API.
type ClipRequest = { videoId: string; startSeconds?: number; endSeconds?: number };
type YTPlayer = {
  destroy(): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlaybackRate(): number;
  getAvailablePlaybackRates(): number[];
  setPlaybackRate(rate: number): void;
  loadVideoById(request: ClipRequest): void;
  cueVideoById(request: ClipRequest): void;
};
type YTEvent = { data: number };
type YTNamespace = {
  Player: new (
    element: HTMLElement,
    options: {
      events: {
        onReady?: () => void;
        onStateChange?: (event: YTEvent) => void;
        onPlaybackRateChange?: (event: YTEvent) => void;
        onError?: (event: YTEvent) => void;
      };
    },
  ) => YTPlayer;
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const STATE_ENDED = 0;
const STATE_PLAYING = 1;
const STATE_CUED = 5;
const READY_TIMEOUT_MS = 15_000;
// Some mobile players ignore a rate change made synchronously in the PLAYING event.
const RATE_AFTER_PLAY_DELAY_MS = 150;
const RATE_READBACK_DELAY_MS = 650;

let apiPromise: Promise<YTNamespace> | null = null;

function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      if (window.YT) resolve(window.YT);
    };
    const script = document.createElement("script");
    script.src = "https://www.youtube.com/iframe_api";
    script.async = true;
    script.onerror = () => {
      apiPromise = null;
      script.remove();
      reject(new Error("YouTube IFrame API failed to load"));
    };
    document.head.appendChild(script);
  });
  return apiPromise;
}

export type PlayerStatus = "idle" | "loading" | "ready" | "failed";

type Options = {
  videoId: string | null;
  start: number | null;
  end: number | null;
  rate: number;
};

function clipRequest(videoId: string, start: number | null, end: number | null): ClipRequest {
  const request: ClipRequest = { videoId };
  if (start !== null) request.startSeconds = start;
  if (end !== null) request.endSeconds = end;
  return request;
}

/**
 * Embeds one YouTube video with the official IFrame API. Never autoplays, keeps native
 * controls, plays ranges with startSeconds/endSeconds and reports the speed actually in use.
 */
export function useClipPlayer({ videoId, start, end, rate }: Options) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YTPlayer | null>(null);
  const latest = useRef({ start, end, rate });
  const rateTriedThisLoad = useRef(false);
  const rateApplyTimer = useRef<number | null>(null);
  const rateReadbackTimer = useRef<number | null>(null);

  const [status, setStatus] = useState<PlayerStatus>("idle");
  const [errorCode, setErrorCode] = useState<number | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [availableRates, setAvailableRates] = useState<number[]>([]);
  const [actualRate, setActualRate] = useState<number | null>(null);
  const [hasPlayed, setHasPlayed] = useState(false);

  useEffect(() => {
    latest.current = { start, end, rate };
  }, [start, end, rate]);

  const readMeta = useCallback(() => {
    const player = playerRef.current;
    if (!player) return;
    try {
      const d = player.getDuration();
      if (typeof d === "number" && d > 0) setDuration(d);
      const rates = player.getAvailablePlaybackRates();
      if (Array.isArray(rates) && rates.length > 0) {
        setAvailableRates((prev) => (prev.join() === rates.join() ? prev : [...rates]));
      }
      const r = player.getPlaybackRate();
      if (typeof r === "number" && r > 0) setActualRate(r);
    } catch {
      // The player is not ready for these calls yet; the next tick retries.
    }
  }, []);

  // Asks for the preferred speed, then reads back what the player really uses.
  const requestRate = useCallback(
    (preferred: number) => {
      const player = playerRef.current;
      if (!player) return;
      try {
        if (player.getPlaybackRate() !== preferred) player.setPlaybackRate(preferred);
      } catch {
        // Ignored: the read-back below reports the real speed.
      }
      readMeta();
    },
    [readMeta],
  );

  const clearRateTimers = useCallback(() => {
    if (rateApplyTimer.current !== null) window.clearTimeout(rateApplyTimer.current);
    if (rateReadbackTimer.current !== null) window.clearTimeout(rateReadbackTimer.current);
    rateApplyTimer.current = null;
    rateReadbackTimer.current = null;
  }, []);

  const scheduleRateReadback = useCallback(() => {
    if (rateReadbackTimer.current !== null) window.clearTimeout(rateReadbackTimer.current);
    rateReadbackTimer.current = window.setTimeout(() => {
      rateReadbackTimer.current = null;
      readMeta();
    }, RATE_READBACK_DELAY_MS);
  }, [readMeta]);

  /** A deliberate tap may request the preference again; automatic retries never loop. */
  const applyPreferredRate = useCallback((): boolean => {
    if (!playerRef.current) return false;
    rateTriedThisLoad.current = true;
    requestRate(latest.current.rate);
    scheduleRateReadback();
    return true;
  }, [requestRate, scheduleRateReadback]);

  useEffect(() => {
    const host = hostRef.current;
    setErrorCode(null);
    setDuration(null);
    setAvailableRates([]);
    setActualRate(null);
    setHasPlayed(false);
    if (!isValidVideoId(videoId) || !host) {
      setStatus("idle");
      return;
    }
    setStatus("loading");
    rateTriedThisLoad.current = false;
    let cancelled = false;
    let responded = false;
    let player: YTPlayer | null = null;

    // The iframe is built here (not from user input) so the Referer policy YouTube requires
    // is set before the first request; only a validated video ID reaches the URL.
    const params = new URLSearchParams({
      enablejsapi: "1",
      playsinline: "1",
      rel: "0",
      origin: window.location.origin,
    });
    const initial = latest.current;
    if (initial.start !== null) params.set("start", String(initial.start));
    if (initial.end !== null) params.set("end", String(initial.end));
    const iframe = document.createElement("iframe");
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.title = "YouTube";
    iframe.allow =
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    iframe.className = "absolute inset-0 h-full w-full border-0";
    iframe.src = `https://www.youtube.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
    host.appendChild(iframe);

    const timeout = window.setTimeout(() => {
      if (!cancelled && !responded) setStatus("failed");
    }, READY_TIMEOUT_MS);
    const ticker = window.setInterval(readMeta, 1000);

    loadYouTubeApi()
      .then((YT) => {
        if (cancelled) return;
        player = new YT.Player(iframe, {
          events: {
            onReady: () => {
              if (cancelled) return;
              responded = true;
              playerRef.current = player;
              setStatus("ready");
              requestRate(latest.current.rate);
            },
            onStateChange: (event) => {
              if (cancelled) return;
              if (event.data === STATE_CUED) {
                clearRateTimers();
                rateTriedThisLoad.current = false;
                requestRate(latest.current.rate);
              } else if (event.data === STATE_PLAYING) {
                setHasPlayed(true);
                // Once per load, after playback settles, so a native-menu speed is not fought.
                if (!rateTriedThisLoad.current) {
                  rateTriedThisLoad.current = true;
                  if (rateApplyTimer.current !== null) {
                    window.clearTimeout(rateApplyTimer.current);
                  }
                  rateApplyTimer.current = window.setTimeout(() => {
                    rateApplyTimer.current = null;
                    requestRate(latest.current.rate);
                    scheduleRateReadback();
                  }, RATE_AFTER_PLAY_DELAY_MS);
                }
              } else if (event.data === STATE_ENDED) {
                // Re-cue the whole range: a bare seekTo would drop the end point.
                const { start: s, end: e } = latest.current;
                if (s !== null && e !== null && e > s) {
                  try {
                    player?.cueVideoById(clipRequest(videoId, s, e));
                  } catch {
                    // Native replay still works.
                  }
                }
              }
              readMeta();
            },
            onPlaybackRateChange: (event) => {
              if (!cancelled && event.data > 0) setActualRate(event.data);
            },
            onError: (event) => {
              if (cancelled) return;
              responded = true;
              setErrorCode(event.data);
            },
          },
        });
      })
      .catch(() => {
        if (!cancelled) setStatus("failed");
      });

    return () => {
      cancelled = true;
      clearRateTimers();
      window.clearTimeout(timeout);
      window.clearInterval(ticker);
      playerRef.current = null;
      try {
        player?.destroy();
      } catch {
        // Already gone.
      }
      iframe.remove();
    };
  }, [videoId, readMeta, requestRate, clearRateTimers, scheduleRateReadback]);

  // A speed picked in our own controls is applied straight away.
  useEffect(() => {
    requestRate(rate);
  }, [rate, requestRate]);

  const getCurrentTime = useCallback((): number | null => {
    try {
      const t = playerRef.current?.getCurrentTime();
      return typeof t === "number" && Number.isFinite(t) ? t : null;
    } catch {
      return null;
    }
  }, []);

  /** Loads a range (start, and end when given) after a tap or drag; false if not ready. */
  const playClip = useCallback(
    (clipStart: number, clipEnd: number | null): boolean => {
      const player = playerRef.current;
      if (!player || !isValidVideoId(videoId)) return false;
      if (!Number.isSafeInteger(clipStart) || clipStart < 0) return false;
      if (clipEnd !== null && (!Number.isSafeInteger(clipEnd) || clipEnd <= clipStart))
        return false;
      try {
        clearRateTimers();
        rateTriedThisLoad.current = false;
        setErrorCode(null);
        player.loadVideoById(clipRequest(videoId, clipStart, clipEnd));
        requestRate(latest.current.rate);
        return true;
      } catch {
        return false;
      }
    },
    [videoId, requestRate, clearRateTimers],
  );

  return {
    hostRef,
    status,
    errorCode,
    duration,
    availableRates,
    actualRate,
    hasPlayed,
    getCurrentTime,
    playClip,
    applyPreferredRate,
  };
}

export type ClipPlayer = ReturnType<typeof useClipPlayer>;
