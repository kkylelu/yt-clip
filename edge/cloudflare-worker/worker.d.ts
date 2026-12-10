export type PreviewLang = "zh" | "en";

export interface ParsedClipParams {
  videoId: string;
  lang: PreviewLang;
  clip: {
    start: number;
    end: number;
    rate: number;
  } | null;
}

export interface PreviewImage {
  url: string;
  width: number;
  height: number;
}

export interface PreviewMeta {
  htmlLang: string;
  title: string;
  description: string;
  url: string;
  imageUrl: string;
  imageWidth: number;
  imageHeight: number;
}

export function isValidVideoId(value: unknown): value is string;
export function parseWholeSeconds(value: unknown): number | null;
export function normalizeRate(value: unknown): number;
export function formatTime(totalSeconds: number): string;
export function formatShortLength(seconds: number, lang: PreviewLang): string;
export function formatClipSummary(
  start: number,
  end: number,
  rate: number,
  lang: PreviewLang,
): string;
export function parseClipParams(searchParams: URLSearchParams): ParsedClipParams | null;
export function buildCanonicalUrl(parsed: ParsedClipParams, origin?: string): string;
export function isPreviewBot(userAgent: string | null): boolean;
export function sanitizeExternalTitle(raw: unknown): string | null;
export function escapeHtmlAttr(value: string | number): string;
export function buildPreviewMeta(
  parsed: ParsedClipParams,
  options?: {
    origin?: string;
    image?: PreviewImage;
    videoTitle?: string | null;
  },
): PreviewMeta;
export function buildDefaultPageMeta(
  pathname: string,
  lang: PreviewLang,
  origin?: string,
): PreviewMeta;
export function buildInjectedMetaTags(meta: PreviewMeta): string;
export function rewriteHtmlResponse(originResponse: Response, meta: PreviewMeta): Response;

declare const worker: {
  fetch(request: Request, env?: Record<string, unknown>, ctx?: unknown): Promise<Response>;
};

export default worker;
