import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useHydrated } from "@tanstack/react-router";
import {
  ArrowLeftToLine,
  ArrowRightToLine,
  ClipboardPaste,
  Clock,
  Eye,
  Link2,
  MessageCircle,
  Play,
  Scissors,
  Share2,
  SlidersHorizontal,
  Youtube,
  Zap,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";

import { useClipPlayer } from "@/hooks/use-clip-player";
import { useLang, useT } from "@/hooks/use-lang";
import { useTrackPlayer } from "@/hooks/use-track-player";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/analytics";
import {
  CLIP_LENGTH_PRESETS,
  LINE_SHARE_DEFAULTS_TO_EXTERNAL_BROWSER,
  SAMPLE_CLIP,
  buildLineShareUrl,
  buildShareUrl,
  buildYouTubeWatchUrl,
  endFromLength,
  endPreviewStart,
  formatLengthLabel,
  formatRate,
  formatShortLength,
  formatTime,
  parseTimeInput,
  parseYouTubeUrl,
  shareRateOptions,
  validateClipRange,
  type Clip,
  type ClipSearch,
} from "@/lib/clip";
import { cn } from "@/lib/utils";
import { ClipRangeSlider } from "./ClipRangeSlider";
import { copyText } from "./copy";
import {
  card,
  clayButton,
  PlayerFrame,
  PlayerProblems,
  RateStatus,
  Shell,
  softButton,
  textLink,
  TopBar,
} from "./shared";

const timePill =
  "flex h-11 min-w-0 items-center gap-1 rounded-full border border-border bg-background px-1 focus-within:border-clip max-[359px]:gap-0 max-[359px]:px-0.5";
const timeInput =
  "h-9 w-full min-w-0 bg-transparent font-mono text-sm font-medium tabular-nums outline-hidden placeholder:text-subtle max-[359px]:text-xs";
const iconButton =
  "grid size-9 shrink-0 cursor-pointer place-items-center rounded-full text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground max-[359px]:size-8";

export type EditorDraft = {
  videoId: string | null;
  start: number | null;
  end: number | null;
  rate: number;
};

type Props = {
  initial: ClipSearch;
  /** Called with the current draft so the page can mirror it into the URL. */
  onDraftChange: (draft: EditorDraft) => void;
};

export function ClipEditor({ initial, onDraftChange }: Props) {
  const hydrated = useHydrated();
  const ids = useId();
  const lang = useLang();
  const t = useT();
  const [urlText, setUrlText] = useState(initial.v ? `https://youtu.be/${initial.v}` : "");
  const [startText, setStartText] = useState(initial.s !== undefined ? formatTime(initial.s) : "");
  const [endText, setEndText] = useState(initial.e !== undefined ? formatTime(initial.e) : "");
  const [rate, setRate] = useState(initial.r ?? 1);
  const [message, setMessage] = useState<string | null>(null);
  const [manualShareUrl, setManualShareUrl] = useState<string | null>(null);
  // Keeps the top-bar link field mounted while its text is being edited.
  const [barActive, setBarActive] = useState(false);
  const linkFieldRef = useRef<HTMLInputElement | null>(null);
  const videoSourceRef = useRef<"paste_button" | "manual_input" | "sample" | "url_param">(
    initial.v ? "url_param" : "manual_input",
  );
  const lastScreenRef = useRef<string | null>(null);
  const lastLoadedVideoRef = useRef<string | null>(null);
  const lastRangeReadyVideoRef = useRef<string | null>(null);
  const lastInputErrorRef = useRef<string | null>(null);

  const link = useMemo(() => parseYouTubeUrl(urlText), [urlText]);
  const videoId = link?.videoId ?? null;
  const start = startText.trim() === "" ? null : parseTimeInput(startText);
  const end = endText.trim() === "" ? null : parseTimeInput(endText);
  const orderOk = start !== null && end !== null && end > start;

  const player = useClipPlayer({
    videoId,
    start,
    end: orderOk ? end : null,
    rate,
  });
  useTrackPlayer(player, "editor", videoId, rate);

  const urlError = urlText.trim() !== "" && !link ? t.urlError : null;
  const startError = startText.trim() !== "" && start === null ? t.startFormatError : null;
  const endFormatError = endText.trim() !== "" && end === null ? t.endFormatError : null;
  const rangeProblem =
    start !== null && end !== null ? validateClipRange(start, end, player.duration) : null;
  const endError =
    endFormatError ??
    (rangeProblem === "order"
      ? t.endOrderError
      : rangeProblem === "beyond-duration" && player.duration !== null
        ? t.endBeyondError(formatTime(player.duration))
        : null);

  const clip: Clip | null =
    videoId && start !== null && end !== null && !rangeProblem
      ? { videoId, start, end, rate }
      : null;

  useEffect(() => {
    onDraftChange({ videoId, start, end, rate });
  }, [onDraftChange, videoId, start, end, rate]);

  // Screen view: distinguishes landing home vs active editor without firing on slider drags.
  const activeScreen = !videoId && !barActive ? "home" : "editor";
  const hasClip = clip !== null;
  const clipDuration = clip ? clip.end - clip.start : null;
  useEffect(() => {
    const key = `${activeScreen}:${lang}`;
    if (lastScreenRef.current === key) return;
    lastScreenRef.current = key;
    trackEvent({
      event: "yt_clip_screen_view",
      screen_name: activeScreen,
      lang,
      has_clip: hasClip,
    });
  }, [activeScreen, lang, hasClip]);

  // Track when a valid YouTube video is loaded into the editor.
  useEffect(() => {
    if (!videoId) {
      lastLoadedVideoRef.current = null;
      lastRangeReadyVideoRef.current = null;
      return;
    }
    if (lastLoadedVideoRef.current === videoId) return;
    lastLoadedVideoRef.current = videoId;
    trackEvent({
      event: "yt_clip_video_loaded",
      source: videoSourceRef.current,
      had_start_timestamp: link?.startSeconds !== undefined,
      lang,
    });
    videoSourceRef.current = "manual_input";
  }, [videoId, link?.startSeconds, lang]);

  // Track the first time a valid clip range is formed for the loaded video.
  useEffect(() => {
    if (clipDuration === null || !videoId) return;
    if (lastRangeReadyVideoRef.current === videoId) return;
    lastRangeReadyVideoRef.current = videoId;
    trackEvent({
      event: "yt_clip_range_ready",
      clip_duration_s: clipDuration,
      rate,
      lang,
    });
  }, [clipDuration, rate, videoId, lang]);

  // Track input validation friction (deduped so typing does not spam events).
  const activeInputError = urlError
    ? "invalid_url"
    : startError
      ? "invalid_start"
      : endFormatError
        ? "invalid_end"
        : rangeProblem === "order"
          ? "end_before_start"
          : rangeProblem === "beyond-duration"
            ? "end_beyond_duration"
            : null;
  useEffect(() => {
    if (!activeInputError) {
      lastInputErrorRef.current = null;
      return;
    }
    if (lastInputErrorRef.current === activeInputError) return;
    lastInputErrorRef.current = activeInputError;
    trackEvent({
      event: "yt_clip_input_error",
      error_type: activeInputError,
      lang,
    });
  }, [activeInputError, lang]);

  const onUrlChange = (value: string) => {
    setUrlText(value);
    const parsed = parseYouTubeUrl(value);
    // A timestamp in the pasted link becomes the start when none is set yet.
    if (parsed?.startSeconds !== undefined && startText.trim() === "") {
      setStartText(formatTime(parsed.startSeconds));
    }
  };

  const takeCurrentTime = (target: "start" | "end") => {
    const now = player.getCurrentTime();
    if (now === null) {
      setMessage(t.notReadyForTime);
      return;
    }
    setMessage(null);
    const nextStart = target === "start" ? Math.floor(now) : start;
    const nextEnd = target === "end" ? Math.round(now) : end;
    if (target === "start") setStartText(formatTime(Math.floor(now)));
    else setEndText(formatTime(Math.round(now)));
    trackEvent({
      event: "yt_clip_range_set",
      method: target === "start" ? "current_time_start" : "current_time_end",
      range_valid: nextStart !== null && nextEnd !== null && nextEnd > nextStart,
    });
  };

  const applyLength = (length: number) => {
    if (start === null) return;
    const next = endFromLength(start, length, player.duration);
    if (next === null) {
      setMessage(t.noVideoLeft);
      return;
    }
    setEndText(formatTime(next));
    trackEvent({
      event: "yt_clip_range_set",
      method: "length_preset",
      preset_seconds: length,
      range_valid: next > start,
    });
    setMessage(
      next < start + length
        ? t.endAtVideoEnd(formatTime(next))
        : t.endSet(formatTime(next), formatLengthLabel(length, lang)),
    );
  };

  // Releasing a handle plays from there: the new start, or just before the new end.
  const playFromHandle = (moved: "start" | "end", from: number, to: number) => {
    trackEvent({
      event: "yt_clip_range_set",
      method: moved === "start" ? "slider_start" : "slider_end",
      range_valid: to > from,
    });
    const ok =
      moved === "start"
        ? player.playClip(from, end !== null && end > from ? end : null)
        : player.playClip(endPreviewStart(start, to), to);
    if (!ok) return;
    setMessage(
      moved === "start" ? t.playFromStart(formatTime(from)) : t.playEndPreview(formatTime(to)),
    );
  };

  // Speeds come from the player (1× and faster); before it reports any, only 1× is offered.
  const rateOptions = shareRateOptions(player.availableRates, rate);

  const base = hydrated ? window.location.origin + window.location.pathname : "";
  const lineUrl = clip
    ? buildShareUrl(base, clip, { external: LINE_SHARE_DEFAULTS_TO_EXTERNAL_BROWSER, lang })
    : "";

  const preview = () => {
    if (!clip) return;
    const ok = player.playClip(clip.start, clip.end);
    trackEvent({
      event: "yt_clip_preview_click",
      clip_duration_s: clip.end - clip.start,
      rate: clip.rate,
      player_ready: ok,
    });
    setMessage(ok ? t.clipLoaded : t.notReady);
  };

  const share = async () => {
    if (!clip || !lineUrl || !hydrated) return;
    setManualShareUrl(null);
    const clipDuration = clip.end - clip.start;
    if (navigator.share) {
      try {
        await navigator.share({ url: lineUrl });
        trackEvent({
          event: "yt_clip_share",
          method: "native_share",
          clip_duration_s: clipDuration,
          rate: clip.rate,
          lang,
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === "AbortError") {
          trackEvent({
            event: "yt_clip_share",
            method: "native_cancelled",
            clip_duration_s: clipDuration,
            rate: clip.rate,
            lang,
          });
          return;
        }
      }
    }
    if (await copyText(lineUrl)) {
      trackEvent({
        event: "yt_clip_share",
        method: "clipboard_copy",
        clip_duration_s: clipDuration,
        rate: clip.rate,
        lang,
      });
      toast.success(t.linkCopied);
    } else {
      trackEvent({
        event: "yt_clip_share",
        method: "manual_fallback",
        clip_duration_s: clipDuration,
        rate: clip.rate,
        lang,
      });
      setManualShareUrl(lineUrl);
      toast.error(t.shareFailed);
    }
  };

  // Reads the clipboard after a tap; when the browser refuses, the field takes a manual paste.
  const paste = async () => {
    const surface = videoId ? "editor" : "home";
    let text = "";
    try {
      text = (await navigator.clipboard?.readText?.()) ?? "";
    } catch {
      text = "";
    }
    const trimmed = text.trim();
    if (trimmed === "") {
      trackEvent({
        event: "yt_clip_paste_click",
        surface,
        result: "empty_or_denied",
        lang,
      });
      linkFieldRef.current?.focus();
      toast(t.pasteHint);
      return;
    }
    const parsed = parseYouTubeUrl(trimmed);
    trackEvent({
      event: "yt_clip_paste_click",
      surface,
      result: parsed ? "success" : "invalid_url",
      lang,
    });
    if (parsed) videoSourceRef.current = "paste_button";
    onUrlChange(trimmed);
  };

  const trySample = () => {
    trackEvent({ event: "yt_clip_try_sample", lang });
    videoSourceRef.current = "sample";
    setUrlText(`https://youtu.be/${SAMPLE_CLIP.videoId}`);
    setStartText(formatTime(SAMPLE_CLIP.start));
    setEndText(formatTime(SAMPLE_CLIP.end));
    setRate(SAMPLE_CLIP.rate);
  };

  const linkField = (className: string, inBar = false) => (
    <input
      ref={linkFieldRef}
      id={`${ids}-url`}
      type="url"
      inputMode="url"
      autoComplete="off"
      autoCapitalize="none"
      spellCheck={false}
      aria-label={t.urlLabel}
      placeholder={t.urlPlaceholder}
      value={urlText}
      onChange={(e) => onUrlChange(e.target.value)}
      onFocus={() => setBarActive(inBar)}
      onBlur={() => setBarActive(false)}
      aria-invalid={urlError ? true : undefined}
      aria-describedby={urlError ? `${ids}-url-error` : undefined}
      className={className}
    />
  );

  const urlErrorLine = urlError && (
    <p id={`${ids}-url-error`} role="alert" className="text-sm text-destructive">
      {urlError}
    </p>
  );

  // Home: no video yet, and the top-bar field is not mid-edit.
  if (!videoId && !barActive) {
    return (
      <Shell key="home">
        <TopBar />

        <section className={cn(card, "flex flex-col items-center gap-3 px-5 py-7 text-center")}>
          <span className="grid size-16 place-items-center rounded-[18px] border border-border bg-background text-clip shadow-warm">
            <Scissors className="size-7" aria-hidden />
          </span>
          <h1 className="font-display text-2xl font-semibold">{t.homeTitle}</h1>
          <p className="text-sm text-muted-foreground">{t.homeSubtitle}</p>
        </section>

        <ol className={cn(card, "flex items-start justify-between gap-1 px-4 py-4")}>
          {[
            { icon: Link2, label: t.steps[0], tone: "bg-background text-clip" },
            { icon: SlidersHorizontal, label: t.steps[1], tone: "bg-background text-clip" },
            { icon: MessageCircle, label: t.steps[2], tone: "bg-share-soft text-share" },
          ].map((step, i) => (
            <li key={step.label} className="contents">
              {i > 0 && <ArrowRight className="mt-3 size-4 shrink-0 text-subtle/60" aria-hidden />}
              <span className="flex flex-1 flex-col items-center gap-2 text-xs font-medium">
                <span
                  className={cn(
                    "grid size-10 place-items-center rounded-full border border-border",
                    step.tone,
                  )}
                >
                  <step.icon className="size-4.5" aria-hidden />
                </span>
                <span>{step.label}</span>
              </span>
            </li>
          ))}
        </ol>

        <section className="space-y-3 rounded-[22px] border border-dashed border-border-strong bg-background p-4">
          <label className="flex h-12 items-center gap-2 rounded-[14px] border border-border bg-card px-3.5 focus-within:border-clip">
            <Link2 className="size-4 shrink-0 text-subtle" aria-hidden />
            {linkField(
              "h-full w-full min-w-0 bg-transparent text-base outline-hidden placeholder:text-subtle",
            )}
          </label>
          {urlErrorLine}
          <button type="button" onClick={paste} className={clayButton}>
            <ClipboardPaste className="size-5" aria-hidden />
            <span>{t.pasteAndStart}</span>
          </button>
          <ul className="flex flex-wrap justify-center gap-2 text-[11px] text-subtle">
            {t.tags.map((host) => (
              <li key={host} className="rounded-full bg-card px-2.5 py-1">
                {host}
              </li>
            ))}
          </ul>
        </section>

        <button type="button" onClick={trySample} className={cn(softButton, "w-full")}>
          <Play className="size-4" aria-hidden />
          <span>{t.trySample}</span>
        </button>

        <p className="text-center text-xs text-subtle">
          <Link to="/about" className="underline-offset-4 hover:underline">
            {t.about}
          </Link>
        </p>
      </Shell>
    );
  }

  // English labels are longer: shrink them, and on narrow phones keep only the icons.
  const smallLabel = lang === "en" ? "text-xs max-[379px]:sr-only" : undefined;
  const lineLabel = lang === "en" ? "max-[359px]:text-xs" : undefined;
  const lengthText = clip ? formatShortLength(clip.end - clip.start, lang) : t.clipFallback;

  return (
    <Shell key="editor">
      <TopBar>
        <div className="flex h-10 min-w-0 flex-1 items-center rounded-full border border-border bg-card pr-1 pl-3.5 focus-within:border-clip">
          {linkField(
            "h-full w-full min-w-0 truncate bg-transparent font-mono text-xs outline-hidden placeholder:text-subtle",
            true,
          )}
          <button
            type="button"
            onClick={paste}
            aria-label={t.pasteNew}
            className={cn(iconButton, "size-8")}
          >
            <ClipboardPaste className="size-4" aria-hidden />
          </button>
        </div>
      </TopBar>

      {urlErrorLine}

      {videoId && (
        <>
          <PlayerFrame player={player} />
          <PlayerProblems player={player} videoId={videoId} start={start} rate={rate} />

          <section aria-label={t.rangeSection} className={cn(card, "space-y-3 p-3.5")}>
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2">
              <div className={timePill}>
                <button
                  type="button"
                  onClick={() => takeCurrentTime("start")}
                  aria-label={t.setStart}
                  title={t.setStartTitle}
                  className={iconButton}
                >
                  <ArrowRightToLine className="size-4" aria-hidden />
                </button>
                <input
                  id={`${ids}-start`}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label={t.start}
                  placeholder={t.start}
                  value={startText}
                  onChange={(e) => setStartText(e.target.value)}
                  aria-invalid={startError ? true : undefined}
                  className={timeInput}
                />
              </div>
              <p className="inline-flex h-9 items-center gap-1 rounded-full bg-clip-soft px-3 font-mono text-xs font-medium text-clip-strong tabular-nums">
                <Scissors className="size-3.5" aria-hidden />
                <span>{lengthText}</span>
              </p>
              <div className={timePill}>
                <input
                  id={`${ids}-end`}
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label={t.end}
                  placeholder={t.end}
                  value={endText}
                  onChange={(e) => setEndText(e.target.value)}
                  aria-invalid={endError ? true : undefined}
                  className={cn(timeInput, "pl-3 text-right")}
                />
                <button
                  type="button"
                  onClick={() => takeCurrentTime("end")}
                  aria-label={t.setEnd}
                  title={t.setEndTitle}
                  className={iconButton}
                >
                  <ArrowLeftToLine className="size-4" aria-hidden />
                </button>
              </div>
            </div>

            {player.duration !== null ? (
              <ClipRangeSlider
                start={start}
                end={end}
                duration={player.duration}
                onStartChange={(seconds) => setStartText(formatTime(seconds))}
                onEndChange={(seconds) => setEndText(formatTime(seconds))}
                onCommit={playFromHandle}
              />
            ) : (
              <p className="grid h-11 place-items-center rounded-[14px] bg-secondary text-xs text-subtle">
                {t.sliderPending}
              </p>
            )}

            <div className="flex items-center gap-1.5">
              <Clock className="size-4 shrink-0 text-subtle" aria-hidden />
              <div role="group" aria-label={t.lengthGroup} className="flex flex-1 gap-1.5">
                {CLIP_LENGTH_PRESETS.map((length) => {
                  const active = start !== null && end === start + length;
                  return (
                    <button
                      key={length}
                      type="button"
                      disabled={start === null}
                      aria-pressed={active}
                      onClick={() => applyLength(length)}
                      className={cn(
                        "h-10 min-w-0 flex-1 cursor-pointer rounded-full border text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50",
                        active
                          ? "border-clip bg-clip text-primary-foreground"
                          : "border-border bg-background hover:bg-secondary",
                      )}
                    >
                      {formatShortLength(length, lang)}
                    </button>
                  );
                })}
              </div>
            </div>

            {(startError || endError) && (
              <div role="alert" className="space-y-1 text-sm text-destructive">
                {startError && <p>{startError}</p>}
                {endError && <p>{endError}</p>}
              </div>
            )}
            <p className="text-[11px] leading-relaxed text-subtle">
              {start === null ? t.hintNoStart : t.hintDrag}
            </p>
          </section>

          <section className={cn(card, "space-y-2 p-2.5")}>
            <div className="flex items-center gap-2">
              <Zap className="ml-1.5 size-4 shrink-0 text-subtle" aria-hidden />
              <div
                role="group"
                aria-label={t.rateGroup}
                className="flex min-w-0 flex-1 gap-1 rounded-full bg-secondary p-1"
              >
                {rateOptions.map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={option === rate}
                    onClick={() => {
                      if (option !== rate) {
                        trackEvent({ event: "yt_clip_rate_select", rate: option });
                      }
                      setRate(option);
                    }}
                    className={cn(
                      "h-10 min-w-0 flex-1 cursor-pointer rounded-full font-mono text-xs tabular-nums transition-colors",
                      option === rate
                        ? "bg-background font-medium text-foreground shadow-sm dark:bg-clip dark:text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {formatRate(option)}
                  </button>
                ))}
              </div>
            </div>
            <RateStatus player={player} preferred={rate} className="px-2 text-[11px]" />
          </section>

          {message && (
            <p role="status" className="px-1 text-xs leading-relaxed text-muted-foreground">
              {message}
            </p>
          )}

          <div className="grid grid-cols-[1fr_1fr_1.8fr] gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={preview}
              disabled={!clip}
              className={cn(softButton, "h-14 min-w-0 gap-1.5 px-2 text-sm")}
            >
              <Play className="size-4" aria-hidden />
              <span className={smallLabel}>{t.preview}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={share}
              disabled={!clip || !hydrated}
              className={cn(softButton, "h-14 min-w-0 gap-1.5 px-2 text-sm")}
            >
              <Share2 className="size-4" aria-hidden />
              <span className={smallLabel}>{t.share}</span>
            </Button>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                if (!clip || !lineUrl || !hydrated) return;
                trackEvent({
                  event: "yt_clip_share",
                  method: "line",
                  clip_duration_s: clip.end - clip.start,
                  rate: clip.rate,
                  lang,
                });
                window.location.assign(buildLineShareUrl(lineUrl));
              }}
              disabled={!clip || !hydrated}
              aria-label={t.shareLine}
              className="inline-flex h-14 min-w-0 cursor-pointer items-center justify-center gap-1.5 rounded-[16px] bg-share px-2 text-sm font-bold text-share-foreground shadow-share transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
            >
              <MessageCircle className="size-5" aria-hidden />
              <span className={lineLabel}>{t.shareLine}</span>
            </Button>
          </div>

          {manualShareUrl && (
            <textarea
              aria-label={t.manualShare}
              readOnly
              rows={3}
              value={manualShareUrl}
              onFocus={(event) => event.currentTarget.select()}
              className="w-full rounded-[12px] border border-border bg-background p-3 font-mono text-xs break-all outline-hidden"
            />
          )}

          {!clip && <p className="text-center text-xs text-subtle">{t.needRange}</p>}

          <div className="flex flex-wrap items-center justify-center gap-x-5">
            <a
              href={buildYouTubeWatchUrl(videoId, start)}
              target="_blank"
              rel="noopener noreferrer"
              className={textLink}
            >
              <Youtube className="size-3.5" aria-hidden />
              <span>{t.watchOriginal}</span>
            </a>
            {clip && (
              <Link
                to="/"
                search={{ v: clip.videoId, s: clip.start, e: clip.end, r: clip.rate }}
                onClick={() =>
                  trackEvent({
                    event: "yt_clip_preview_recipient_click",
                    clip_duration_s: clip.end - clip.start,
                    rate: clip.rate,
                  })
                }
                className={textLink}
              >
                <Eye className="size-3.5" aria-hidden />
                <span>{t.previewRecipient}</span>
              </Link>
            )}
          </div>
          <p className="text-center text-[11px] leading-relaxed text-subtle">
            <Link to="/about" className="ml-1.5 underline underline-offset-4">
              {t.about}
            </Link>
          </p>
        </>
      )}
    </Shell>
  );
}
