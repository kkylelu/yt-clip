import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Clock, Globe, Lock, Moon, Scissors, Sun, Youtube, Zap } from "lucide-react";

import type { ClipPlayer } from "@/hooks/use-clip-player";
import { useTheme } from "@/hooks/use-theme";
import { useLang, useT } from "@/hooks/use-lang";
import type { Dictionary } from "@/lib/i18n";
import { buildYouTubeWatchUrl, formatRate, formatTime } from "@/lib/clip";
import { cn } from "@/lib/utils";

/** Shared shapes: 22px cards, 16px buttons, full pills. */
export const card = "rounded-[22px] border border-border bg-card";
export const softButton =
  "inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-[16px] border border-border bg-card px-4 text-sm font-medium text-foreground transition-colors hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50";
export const clayButton =
  "inline-flex h-13 w-full cursor-pointer items-center justify-center gap-2 rounded-[16px] bg-clip px-4 text-base font-bold text-primary-foreground shadow-warm transition-colors hover:bg-clip-strong disabled:cursor-not-allowed disabled:opacity-50";
export const topPill =
  "inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-border bg-card px-3.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary";
export const textLink =
  "inline-flex min-h-10 cursor-pointer items-center gap-1.5 text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline disabled:cursor-not-allowed disabled:opacity-50";

/** Phone-width paper column, centred on the oat desk on wider screens. */
export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh sm:py-8">
      <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col gap-4 bg-background px-4 pb-8 sm:min-h-0 sm:rounded-[36px] sm:border sm:border-border sm:shadow-warm">
        {children}
      </main>
    </div>
  );
}

export function Brand() {
  const t = useT();
  return (
    <Link
      to="/"
      search={{}}
      className="inline-flex shrink-0 items-center gap-2"
      aria-label={t.brandHome}
    >
      <span className="grid size-8 place-items-center rounded-full bg-clip text-primary-foreground">
        <Scissors className="size-4" aria-hidden />
      </span>
      <span className="font-display text-lg font-semibold tracking-wide">YT-clip</span>
    </Link>
  );
}

export function TopBar({ children }: { children?: ReactNode }) {
  return (
    <header className="flex h-16 items-center gap-3 pt-2">
      <Brand />
      <div className="flex min-w-0 flex-1 items-center justify-end gap-2">
        {children}
        <ThemeToggle />
        <LangToggle />
      </div>
    </header>
  );
}

/** Personal appearance only: never changes clip URLs or reloads the player. */
export function ThemeToggle() {
  const t = useT();
  const { theme, toggleTheme } = useTheme();
  const label =
    theme === null ? t.toggleTheme : theme === "dark" ? t.switchToLight : t.switchToDark;
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={label}
      title={label}
      className={cn(topPill, "size-10 px-0 text-foreground")}
    >
      <Sun className="hidden size-4 dark:block" aria-hidden />
      <Moon className="size-4 dark:hidden" aria-hidden />
    </button>
  );
}

/** Globe switch between Chinese and English; the choice lives in the `lang` URL param. */
export function LangToggle() {
  const lang = useLang();
  const t = useT();
  // A real link, so it also works before the page's scripts have loaded.
  return (
    <Link
      to="."
      search={(prev) => ({ ...prev, lang: lang === "en" ? undefined : "en" })}
      replace
      resetScroll={false}
      aria-label={t.switchLangAria}
      className={cn(topPill, "px-3")}
    >
      <Globe className="size-4" aria-hidden />
      <span className="max-[359px]:hidden">{t.switchLangLabel}</span>
    </Link>
  );
}

export function Notice({
  tone = "info",
  children,
}: {
  tone?: "info" | "warn" | "error";
  children: ReactNode;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={cn(
        "rounded-[18px] border px-4 py-3 text-sm leading-relaxed",
        tone === "info" && "border-border bg-card text-foreground",
        tone === "warn" && "border-amber-border bg-amber-soft text-foreground",
        tone === "error" && "border-destructive/30 bg-destructive/10 text-foreground",
      )}
    >
      {children}
    </div>
  );
}

/** The player box. The hook mounts YouTube's own iframe (with native controls) inside it. */
export function PlayerFrame({ player }: { player: ClipPlayer }) {
  const t = useT();
  return (
    <div className="relative aspect-video w-full overflow-hidden rounded-[20px] border border-border bg-player shadow-warm">
      {player.status !== "ready" && (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-player-foreground/70">
          {player.status === "failed" ? t.playerNotLoaded : t.playerLoading}
        </p>
      )}
      <div ref={player.hostRef} className="absolute inset-0" />
    </div>
  );
}

function YouTubeButton({ videoId, start }: { videoId: string; start: number | null }) {
  const t = useT();
  const hasStart = start !== null && start > 0;
  return (
    <a
      href={buildYouTubeWatchUrl(videoId, start)}
      target="_blank"
      rel="noopener noreferrer"
      className={clayButton}
    >
      <Youtube className="size-5 shrink-0" aria-hidden />
      <span>{t.watchOnYouTube(hasStart ? formatTime(start) : null)}</span>
    </a>
  );
}

function errorText(t: Dictionary, code: number): { title: string; body: string } {
  switch (code) {
    case 153:
      return { title: t.error153Title, body: t.error153Body };
    case 100:
      return { title: t.error100Title, body: t.error100Body };
    case 2:
      return { title: t.error2Title, body: t.error2Body };
    case 5:
      return { title: t.error5Title, body: t.error5Body };
    default:
      return { title: t.errorOtherTitle(code), body: t.errorOtherBody };
  }
}

type ProblemProps = {
  player: ClipPlayer;
  videoId: string;
  start: number | null;
  rate: number;
};

/** Embed-blocked videos get the lock card; other failures a short notice. Never bypassed. */
export function PlayerProblems({ player, videoId, start, rate }: ProblemProps) {
  const t = useT();
  const code = player.errorCode;
  if (code === 101 || code === 150) {
    return (
      <section
        role="alert"
        className={cn(card, "flex flex-col items-center gap-3 p-5 text-center")}
      >
        <span className="grid size-14 place-items-center rounded-[18px] border border-clip/25 bg-clip-soft text-clip-strong">
          <Lock className="size-6" aria-hidden />
        </span>
        <h2 className="font-display text-xl font-semibold">{t.blockedTitle}</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          <span>{t.blockedBody(code)}</span>
          <br />
          <span>{t.blockedHint}</span>
        </p>
        <p className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 font-mono text-xs tabular-nums">
          <Clock className="size-3.5 text-subtle" aria-hidden />
          <span>{t.startsAt(formatTime(start ?? 0))}</span>
          <span className="text-subtle">·</span>
          <Zap className="size-3.5 text-subtle" aria-hidden />
          <span>{formatRate(rate)}</span>
        </p>
        <YouTubeButton videoId={videoId} start={start} />
        <p className="text-xs text-subtle">{t.blockedNote}</p>
      </section>
    );
  }
  if (code !== null) {
    const { title, body } = errorText(t, code);
    const isHttps = typeof window !== "undefined" && window.location.protocol === "https:";
    return (
      <Notice tone="error">
        <p className="font-semibold">{title}</p>
        <p className="mt-1">{body}</p>
        {code === 153 && (
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>{t.pageUrl(isHttps)}</li>
            <li>{t.referrerNote}</li>
            <li>{t.lineNote}</li>
          </ul>
        )}
      </Notice>
    );
  }
  if (player.status === "failed") {
    return (
      <Notice tone="error">
        <p className="font-semibold">{t.loadFailedTitle}</p>
        <p className="mt-1">{t.loadFailedBody}</p>
      </Notice>
    );
  }
  return null;
}

/** Says which speed is really in use; never claims the preferred one unless confirmed. */
export function RateStatus({
  player,
  preferred,
  className,
}: {
  player: ClipPlayer;
  preferred: number;
  className?: string;
}) {
  const t = useT();
  const { actualRate, availableRates, hasPlayed } = player;
  let text: string;
  if (actualRate === null) {
    text = t.rateWaiting(formatRate(preferred));
  } else if (actualRate === preferred) {
    text = hasPlayed ? t.rateApplied(formatRate(actualRate)) : t.rateSet(formatRate(preferred));
  } else if (availableRates.length > 1 && !availableRates.includes(preferred)) {
    text = t.rateUnsupported(formatRate(preferred), formatRate(actualRate));
  } else if (!hasPlayed) {
    text = t.ratePending(formatRate(preferred), formatRate(actualRate));
  } else {
    text = t.rateNotApplied(formatRate(preferred), formatRate(actualRate));
  }
  return (
    <p
      role="status"
      data-testid="rate-status"
      className={cn("text-xs leading-relaxed text-muted-foreground", className)}
    >
      {text}
    </p>
  );
}

/** Where the clip sits inside the whole video, once the duration is known. */
export function ClipTrack({
  start,
  end,
  duration,
}: {
  start: number;
  end: number;
  duration: number | null;
}) {
  const t = useT();
  if (!duration || duration <= 0) return null;
  const left = Math.min(100, (start / duration) * 100);
  const width = Math.max(1.5, Math.min(100 - left, ((end - start) / duration) * 100));
  return (
    <div className="space-y-1 px-1" aria-hidden>
      <div className="relative h-1.5 overflow-hidden rounded-full bg-secondary">
        <div
          className="absolute inset-y-0 rounded-full bg-clip"
          style={{ left: `${left}%`, width: `${width}%` }}
        />
      </div>
      <div className="flex justify-between font-mono text-[11px] text-subtle tabular-nums">
        <span>0:00</span>
        <span>{t.videoLength(formatTime(duration))}</span>
      </div>
    </div>
  );
}
