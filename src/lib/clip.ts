// Pure helpers for YouTube clip links: parsing, validation and URL building.
import type { Lang } from "./i18n";

/**
 * Whether "複製 LINE 分享連結" copies the openExternalBrowser=1 variant.
 * Flip to true only after real-device testing shows playback inside LINE is unreliable.
 */
export const LINE_SHARE_DEFAULTS_TO_EXTERNAL_BROWSER = false;

export type Clip = { videoId: string; start: number; end: number; rate: number };
/** Homepage example: 12:30–17:30 at 2×; playback still requires a user action. */
export const SAMPLE_CLIP: Readonly<Clip> = {
  videoId: "lN8VK0qzKGw",
  start: 750,
  end: 1050,
  rate: 2,
};
export type ParsedLink = { videoId: string; startSeconds?: number };
export type RangeProblem = "order" | "beyond-duration";

const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;
const WATCH_HOSTS = new Set([
  "youtube.com",
  "www.youtube.com",
  "m.youtube.com",
  "music.youtube.com",
]);
const SHORT_HOSTS = new Set(["youtu.be", "www.youtu.be"]);
const ID_PATH_PREFIXES = new Set(["shorts", "embed", "live", "v"]);

export function isValidVideoId(value: unknown): value is string {
  return typeof value === "string" && VIDEO_ID.test(value);
}

function parseTimestampParam(value: string | null): number | null {
  if (!value) return null;
  if (/^\d+s?$/.test(value)) {
    const seconds = Number.parseInt(value, 10);
    return Number.isSafeInteger(seconds) ? seconds : null;
  }
  const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/.exec(value);
  if (!match) return null;
  const total = Number(match[1] ?? 0) * 3600 + Number(match[2] ?? 0) * 60 + Number(match[3] ?? 0);
  return Number.isSafeInteger(total) ? total : null;
}

/** Accepts watch, youtu.be, Shorts, embed and live links on trusted YouTube hosts only. */
export function parseYouTubeUrl(input: string): ParsedLink | null {
  const trimmed = input.trim();
  if (!trimmed) return null;
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (url.username || url.password || url.port) return null;

  const host = url.hostname.toLowerCase();
  const segments = url.pathname.split("/").filter(Boolean);
  let id: string | null | undefined = null;
  if (SHORT_HOSTS.has(host)) {
    id = segments.length === 1 ? segments[0] : null;
  } else if (WATCH_HOSTS.has(host)) {
    const first = segments[0];
    if (first === "watch" && segments.length === 1) id = url.searchParams.get("v");
    else if (first && ID_PATH_PREFIXES.has(first) && segments.length === 2) id = segments[1];
  }
  if (!isValidVideoId(id)) return null;

  const t = parseTimestampParam(url.searchParams.get("t") ?? url.searchParams.get("start"));
  return t === null ? { videoId: id } : { videoId: id, startSeconds: t };
}

/** Parses "133", "2:13" or "0:02:13" into whole seconds; null when malformed. */
export function parseTimeInput(text: string): number | null {
  const value = text.trim().replace(/：/g, ":");
  if (/^\d+$/.test(value)) {
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : null;
  }
  if (!/^\d+:\d{1,2}(:\d{1,2})?$/.test(value)) return null;
  const parts = value.split(":").map(Number);
  const seconds = parts[parts.length - 1] ?? 0;
  const minutes = parts[parts.length - 2] ?? 0;
  const hours = parts.length === 3 ? (parts[0] ?? 0) : 0;
  if (seconds >= 60) return null;
  if (parts.length === 3 && minutes >= 60) return null;
  const total = hours * 3600 + minutes * 60 + seconds;
  return Number.isSafeInteger(total) ? total : null;
}

export function formatTime(totalSeconds: number): string {
  const total = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function formatRate(rate: number): string {
  return `${rate}×`;
}

/** Rule: 0 ≤ start < end, and end must not exceed the video duration once it is known. */
export function validateClipRange(
  start: number,
  end: number,
  duration: number | null,
): RangeProblem | null {
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 0 || end <= start) {
    return "order";
  }
  if (duration !== null && duration > 0 && end > duration) return "beyond-duration";
  return null;
}

export function normalizeRate(value: unknown): number {
  const n = typeof value === "number" ? value : typeof value === "string" ? Number(value) : NaN;
  return Number.isFinite(n) && n > 0 && n <= 4 ? n : 1;
}

function toWholeSeconds(value: unknown): number | null {
  if (typeof value === "number") return Number.isSafeInteger(value) && value >= 0 ? value : null;
  if (typeof value === "string" && /^\d+$/.test(value)) {
    const n = Number(value);
    return Number.isSafeInteger(n) ? n : null;
  }
  return null;
}

export type ClipSearch = { v?: string; s?: number; e?: number; r?: number; edit?: "1" };

/** Reads raw URL params; anything malformed is dropped rather than trusted. */
export function readClipSearch(raw: Record<string, unknown>): ClipSearch {
  const out: ClipSearch = {};
  const v = raw["v"];
  if (isValidVideoId(v)) out.v = v;
  const s = toWholeSeconds(raw["s"]);
  if (s !== null) out.s = s;
  const e = toWholeSeconds(raw["e"]);
  if (e !== null) out.e = e;
  if (raw["r"] !== undefined) out.r = normalizeRate(raw["r"]);
  if (String(raw["edit"]) === "1") out.edit = "1";
  return out;
}

/** A complete, valid clip from URL params, or null when the link is not a usable share link. */
export function clipFromSearch(search: ClipSearch): Clip | null {
  if (!isValidVideoId(search.v) || search.s === undefined || search.e === undefined) return null;
  if (validateClipRange(search.s, search.e, null)) return null;
  return { videoId: search.v, start: search.s, end: search.e, rate: normalizeRate(search.r) };
}

/** base is origin + path (or "" for a relative link). */
export function buildShareUrl(
  base: string,
  clip: Clip,
  options: { external: boolean; lang?: Lang },
): string {
  const params = new URLSearchParams({
    v: clip.videoId,
    s: String(clip.start),
    e: String(clip.end),
    r: String(clip.rate),
  });
  // English recipients get the English page; Chinese is the default and adds nothing.
  if (options.lang === "en") params.set("lang", "en");
  if (options.external) params.set("openExternalBrowser", "1");
  return `${base}?${params.toString()}`;
}

/** Official LINE share scheme: share only the clip URL, encoded exactly once. */
export function buildLineShareUrl(clipUrl: string): string {
  return `https://line.me/R/share?text=${encodeURIComponent(clipUrl)}`;
}

/** YouTube's compact video cover; never interpolate an unvalidated URL parameter. */
export function videoThumbnailUrl(videoId: unknown): string | null {
  return isValidVideoId(videoId) ? `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg` : null;
}

export const DEFAULT_OG_IMAGE_WIDTH = 1200;
export const DEFAULT_OG_IMAGE_HEIGHT = 630;

/** Default site Open Graph cover per language (1200×630). */
export function defaultOgImageUrl(lang: Lang, origin = "https://yt-clip.kylelu.com"): string {
  return `${origin}/${lang === "en" ? "og-image-en.png" : "og-image.png"}`;
}

/** Original video at a timestamp. YouTube keeps only the start: no end, no speed. */
export function buildYouTubeWatchUrl(videoId: string, start: number | null): string {
  const params = new URLSearchParams({ v: videoId });
  if (start !== null && start > 0) params.set("t", `${start}s`);
  return `https://www.youtube.com/watch?${params.toString()}`;
}

/** Quick clip lengths offered once a start is set, in seconds. */
export const CLIP_LENGTH_PRESETS = [10, 30, 60, 180, 300, 600] as const;

export function formatLengthLabel(seconds: number, lang: Lang = "zh"): string {
  if (lang === "en") return seconds < 60 ? `${seconds} sec` : `${seconds / 60} min`;
  return seconds < 60 ? `${seconds} 秒` : `${seconds / 60} 分鐘`;
}

/** Compact length for chips and pills: 30秒, 1分, 1分20秒, 1時5分; 30s, 1m, 1m20s, 1h5m in English. */
export function formatShortLength(seconds: number, lang: Lang = "zh"): string {
  const total = Math.max(0, Math.round(seconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (lang === "en") {
    if (h > 0) return `${h}h${m > 0 ? `${m}m` : ""}`;
    if (m > 0) return `${m}m${s > 0 ? `${s}s` : ""}`;
    return `${s}s`;
  }
  if (h > 0) return `${h}時${m > 0 ? `${m}分` : ""}`;
  if (m > 0) return `${m}分${s > 0 ? `${s}秒` : ""}`;
  return `${s}秒`;
}

/**
 * End point for a quick length: start + length, capped at the video's last whole second
 * once the duration is known. Null when no video is left after the start.
 */
export function endFromLength(
  start: number,
  length: number,
  duration: number | null,
): number | null {
  const wanted = start + length;
  if (duration === null || duration <= 0) return wanted;
  const end = Math.min(wanted, Math.floor(duration));
  return end > start ? end : null;
}

/**
 * Speeds offered as the shared default: 1× and faster only, since clips are shared to save
 * time. A slower speed already chosen (an older link) stays listed so the UI shows the truth.
 */
export function shareRateOptions(reported: readonly number[], current: number): number[] {
  const fast = reported.filter((r) => r >= 1);
  const options = fast.length > 0 ? fast : [1];
  return options.includes(current) ? options : [...options, current].sort((a, b) => a - b);
}

/** Seconds of lead-in played before a freshly dragged end point, to judge where it cuts. */
export const END_PREVIEW_LEAD_SECONDS = 3;

/** Where playback starts when previewing a dragged end point: never before the clip start. */
export function endPreviewStart(start: number | null, end: number): number {
  return Math.max(start ?? 0, end - END_PREVIEW_LEAD_SECONDS, 0);
}
