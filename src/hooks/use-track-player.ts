import { useEffect, useRef } from "react";

import type { ClipPlayer } from "@/hooks/use-clip-player";
import { trackEvent, type PlayerSurface } from "@/lib/analytics";

// Slightly longer than useClipPlayer's play+readback settling window (150ms + 650ms).
const PLAY_RATE_SETTLE_MS = 900;

/** Tracks player readiness, first playback (with speed confirmation), and errors once per load. */
export function useTrackPlayer(
  player: ClipPlayer,
  surface: PlayerSurface,
  videoId: string | null,
  preferredRate: number,
) {
  const readyTracked = useRef<string | null>(null);
  const playTracked = useRef<string | null>(null);
  const errorTracked = useRef<string | null>(null);
  const latestRate = useRef({ preferredRate, actualRate: player.actualRate });

  useEffect(() => {
    latestRate.current = { preferredRate, actualRate: player.actualRate };
  }, [preferredRate, player.actualRate]);

  useEffect(() => {
    readyTracked.current = null;
    playTracked.current = null;
    errorTracked.current = null;
  }, [videoId]);

  useEffect(() => {
    if (!videoId || player.status !== "ready") return;
    if (readyTracked.current === videoId) return;
    readyTracked.current = videoId;
    trackEvent({
      event: "yt_clip_player_ready",
      surface,
      video_duration_s: player.duration !== null ? Math.round(player.duration) : null,
    });
  }, [videoId, surface, player.status, player.duration]);

  useEffect(() => {
    if (!videoId || !player.hasPlayed) return;
    if (playTracked.current === videoId) return;
    playTracked.current = videoId;
    const timer = window.setTimeout(() => {
      const { preferredRate: pref, actualRate: actual } = latestRate.current;
      trackEvent({
        event: "yt_clip_player_play",
        surface,
        preferred_rate: pref,
        actual_rate: actual,
        rate_matched: actual !== null && actual === pref,
      });
    }, PLAY_RATE_SETTLE_MS);
    return () => window.clearTimeout(timer);
  }, [videoId, surface, player.hasPlayed]);

  useEffect(() => {
    if (!videoId) return;
    const code =
      player.errorCode !== null
        ? player.errorCode
        : player.status === "failed"
          ? "load_failed"
          : null;
    if (code === null) return;
    const key = `${videoId}:${code}`;
    if (errorTracked.current === key) return;
    errorTracked.current = key;
    trackEvent({
      event: "yt_clip_player_error",
      surface,
      error_code: code,
    });
  }, [videoId, surface, player.errorCode, player.status]);
}
