import { useEffect, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { RotateCcw, Scissors, Share2, Youtube, Zap } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useClipPlayer } from "@/hooks/use-clip-player";
import { useLang, useT } from "@/hooks/use-lang";
import { useTrackPlayer } from "@/hooks/use-track-player";
import { trackEvent } from "@/lib/analytics";
import {
  LINE_SHARE_DEFAULTS_TO_EXTERNAL_BROWSER,
  buildShareUrl,
  buildYouTubeWatchUrl,
  formatRate,
  formatTime,
  validateClipRange,
  type Clip,
} from "@/lib/clip";
import { cn } from "@/lib/utils";
import {
  card,
  ClipTrack,
  Notice,
  PlayerFrame,
  PlayerProblems,
  RateStatus,
  Shell,
  softButton,
  TopBar,
  topPill,
} from "./shared";
import { copyText } from "./copy";

/** What a recipient sees: the range and speed, the player, then replay and the original. */
export function ClipShareView({ clip }: { clip: Clip }) {
  const lang = useLang();
  const t = useT();
  const player = useClipPlayer({
    videoId: clip.videoId,
    start: clip.start,
    end: clip.end,
    rate: clip.rate,
  });
  useTrackPlayer(player, "recipient", clip.videoId, clip.rate);
  const lastScreenRef = useRef<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [manualUrl, setManualUrl] = useState<string | null>(null);
  const beyond = validateClipRange(clip.start, clip.end, player.duration) === "beyond-duration";
  const rateOff = player.status === "ready" && player.actualRate !== clip.rate;

  useEffect(() => {
    const key = `recipient:${lang}:${clip.videoId}`;
    if (lastScreenRef.current === key) return;
    lastScreenRef.current = key;
    trackEvent({
      event: "yt_clip_screen_view",
      screen_name: "recipient",
      lang,
      has_clip: true,
    });
  }, [lang, clip.videoId]);

  const replay = () => {
    trackEvent({ event: "yt_clip_recipient_action", action: "replay", lang });
    const ok = player.playClip(clip.start, clip.end);
    setMessage(ok ? t.replayLoaded : t.replayNotReady);
  };

  const applyRate = () => {
    trackEvent({ event: "yt_clip_recipient_action", action: "reapply_rate", lang });
    const ok = player.applyPreferredRate();
    setMessage(ok ? t.rateRequested(formatRate(clip.rate)) : t.notReady);
  };

  const copyLink = async (external: boolean) => {
    const url = buildShareUrl(window.location.origin + window.location.pathname, clip, {
      external,
      lang,
    });
    if (await copyText(url)) {
      trackEvent({ event: "yt_clip_recipient_action", action: "copy_link", lang });
      setManualUrl(null);
      setMessage(null);
      toast.success(external ? t.externalCopied : t.clipCopied);
    } else {
      trackEvent({ event: "yt_clip_recipient_action", action: "copy_link_failed", lang });
      setManualUrl(url);
      toast.error(t.copyFailed);
    }
  };

  return (
    <Shell>
      <TopBar>
        <button
          type="button"
          onClick={() => copyLink(LINE_SHARE_DEFAULTS_TO_EXTERNAL_BROWSER)}
          className={topPill}
        >
          <Share2 className="size-3.5" aria-hidden />
          <span className="max-[379px]:sr-only">{t.copyLink}</span>
        </button>
      </TopBar>

      <section aria-label={t.clipSettings} className={cn(card, "flex items-center gap-3 p-4")}>
        <h1 className="sr-only">{t.sharedClipHeading}</h1>
        <Scissors className="size-5 shrink-0 text-clip" aria-hidden />
        <div className="min-w-0 flex-1">
          <p className="font-mono text-lg font-medium tabular-nums">
            {`${formatTime(clip.start)} — ${formatTime(clip.end)}`}
          </p>
          <p className="text-xs text-muted-foreground">{t.highlightLabel}</p>
        </div>
        <p
          aria-label={t.preferredRate(formatRate(clip.rate))}
          className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full border border-border bg-background px-3 font-mono text-sm font-medium text-clip-strong tabular-nums"
        >
          <Zap className="size-3.5" aria-hidden />
          <span>{formatRate(clip.rate)}</span>
        </p>
      </section>

      <div className="space-y-2">
        <PlayerFrame player={player} />
        <ClipTrack start={clip.start} end={clip.end} duration={player.duration} />
        <p className="text-center text-xs text-subtle">{t.noAutoplay}</p>
      </div>

      <PlayerProblems player={player} videoId={clip.videoId} start={clip.start} rate={clip.rate} />

      {rateOff ? (
        <section className="flex items-center gap-3 rounded-[18px] border border-amber-border bg-amber-soft p-3.5">
          <span className="size-2.5 shrink-0 rounded-full bg-amber" aria-hidden />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">
              {player.actualRate !== null
                ? t.currentRate(formatRate(player.actualRate))
                : t.rateUnconfirmed(formatRate(clip.rate))}
            </p>
            <RateStatus player={player} preferred={clip.rate} className="text-[11px]" />
          </div>
          <button
            type="button"
            onClick={applyRate}
            className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-clip px-4 text-sm font-bold text-primary-foreground transition-colors hover:bg-clip-strong"
          >
            <Zap className="size-4" aria-hidden />
            <span>{t.reapplyRate(formatRate(clip.rate))}</span>
          </button>
        </section>
      ) : (
        <div className="flex items-center gap-2 rounded-full border border-border bg-card px-4 py-2.5">
          <Zap className="size-3.5 shrink-0 text-subtle" aria-hidden />
          <RateStatus player={player} preferred={clip.rate} />
        </div>
      )}

      {beyond && player.duration !== null && (
        <Notice tone="warn">
          <span>{t.endBeyondNotice(formatTime(clip.end), formatTime(player.duration))}</span>
        </Notice>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        <button type="button" onClick={replay} className={softButton} aria-label={t.replayAria}>
          <RotateCcw className="size-4" aria-hidden />
          <span>{t.replay}</span>
        </button>
        <a
          href={buildYouTubeWatchUrl(clip.videoId, clip.start)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() =>
            trackEvent({ event: "yt_clip_recipient_action", action: "watch_original", lang })
          }
          className={cn(softButton, "gap-1.5 px-2")}
        >
          <Youtube className="size-4 shrink-0 text-clip" aria-hidden />
          <span className={lang === "en" ? "max-[359px]:text-xs" : undefined}>
            {t.watchOriginal}
          </span>
        </a>
      </div>
      <p className="-mt-2 text-center text-[11px] text-subtle">
        {t.originalNote(formatTime(clip.start))}
      </p>

      {message && (
        <p role="status" className="px-1 text-xs leading-relaxed text-muted-foreground">
          {message}
        </p>
      )}

      <Link
        to="/"
        search={{ edit: "1", v: clip.videoId, s: clip.start, e: clip.end, r: clip.rate }}
        onClick={() => trackEvent({ event: "yt_clip_recipient_action", action: "clip_this", lang })}
        className="inline-flex h-13 w-full items-center justify-center gap-2 rounded-[16px] border-2 border-clip bg-background px-3 text-base font-bold text-clip-strong transition-colors hover:bg-clip-soft"
      >
        <Scissors className="size-4 shrink-0" aria-hidden />
        <span className={lang === "en" ? "max-[379px]:text-sm" : undefined}>{t.clipThis}</span>
      </Link>

      <Button asChild variant="outline" className={cn(softButton, "w-full")}>
        <Link
          to="/"
          search={{}}
          onClick={() =>
            trackEvent({ event: "yt_clip_recipient_action", action: "clip_new", lang })
          }
        >
          <Scissors className="size-4" aria-hidden />
          <span>{t.clipNew}</span>
        </Link>
      </Button>

      {manualUrl && (
        <textarea
          readOnly
          aria-label={t.manualCopy}
          value={manualUrl}
          rows={3}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full rounded-[12px] border border-border bg-card p-3 font-mono text-xs break-all outline-hidden"
        />
      )}

      <p className="text-center text-xs text-subtle">
        <Link to="/about" className="underline-offset-4 hover:underline">
          {t.aboutOnShare}
        </Link>
      </p>
    </Shell>
  );
}
