/**
 * Optional Cloudflare Worker for YT-clip social link previews (LINE, Threads, Facebook, etc.).
 *
 * The YT-clip frontend remains 100% static and runs directly on GitHub Pages without this Worker.
 * Deploying this Worker in front of the site rewrites Open Graph / Twitter metadata on `/?v=...`
 * so link-preview crawlers that do not execute JavaScript display the YouTube video's thumbnail
 * and clip summary.
 */

const VIDEO_ID_RE = /^[A-Za-z0-9_-]{11}$/;
const WHOLE_SECONDS_RE = /^\d+$/;
const DEFAULT_ORIGIN = "https://yt-clip.kylelu.com";
const DEFAULT_OG_IMAGE_WIDTH = 1200;
const DEFAULT_OG_IMAGE_HEIGHT = 630;
const EXTERNAL_FETCH_TIMEOUT_MS = 1500;
const MAX_TITLE_LENGTH = 140;

const PREVIEW_BOT_RE =
  /bot|crawler|spider|preview|facebookexternalhit|facebot|line-poker|line\/|whatsapp|telegram|discord|slack|twitter|linkedin|pinterest|embedly|meta-external|applebot|curl|wget|httpie|postman|insomnia/i;

const COPY = {
  zh: {
    htmlLang: "zh-Hant-TW",
    siteSuffix: "｜YT-clip",
    defaultTitle: "YouTube 重點片段分享｜YT-clip",
    defaultDescription:
      "免註冊、免下載，打開按播放就能看 YouTube 重點片段，接下來換你劃重點分享給好友。",
    aboutTitle: "關於 YT-clip｜YouTube 片段分享",
    aboutDescription:
      "YT-clip 是一個簡單的小工具：把 YouTube 影片的重點片段和倍速做成網址，讓忙碌的朋友直接看重點。",
    defaultOgImagePath: "/og-image.png",
    clipTitle: (summary) => `重點片段 ${summary}｜YT-clip`,
    clipDescription: (summary) => `重點片段 ${summary} · 免註冊、免下載，打開按播放就能看。`,
  },
  en: {
    htmlLang: "en",
    siteSuffix: " | YT-clip",
    defaultTitle: "Share YouTube Highlights | YT-clip",
    defaultDescription:
      "No sign-up, no download. Open the link and press play to watch the highlight of a YouTube video, then clip and share your own.",
    aboutTitle: "About YT-clip | Share YouTube Highlights",
    aboutDescription:
      "YT-clip is a small tool that turns the highlight of a YouTube video, with a playback speed, into a link busy friends can watch right away.",
    defaultOgImagePath: "/og-image-en.png",
    clipTitle: (summary) => `YouTube Highlight ${summary} | YT-clip`,
    clipDescription: (summary) =>
      `Highlight ${summary} · No sign-up, no download. Open and press play.`,
  },
};

export function isValidVideoId(value) {
  return typeof value === "string" && VIDEO_ID_RE.test(value);
}

export function parseWholeSeconds(value) {
  if (typeof value !== "string" || !WHOLE_SECONDS_RE.test(value)) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) && n >= 0 ? n : null;
}

export function normalizeRate(value) {
  if (value === null || value === undefined || value === "") return 1;
  const n = Number(value);
  return Number.isFinite(n) && n > 0 && n <= 4 ? n : 1;
}

export function formatTime(totalSeconds) {
  const total = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = String(total % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${s}` : `${m}:${s}`;
}

export function formatShortLength(seconds, lang) {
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

export function formatClipSummary(start, end, rate, lang) {
  const range = `${formatTime(start)}–${formatTime(end)}`;
  const length = formatShortLength(end - start, lang);
  if (lang === "en") {
    const ratePart = rate !== 1 ? `, ${rate}×` : "";
    return `${range} (${length}${ratePart})`;
  }
  const ratePart = rate !== 1 ? `、${rate}×` : "";
  return `${range}（${length}${ratePart}）`;
}

export function parseClipParams(searchParams) {
  const videoId = searchParams.get("v");
  if (!isValidVideoId(videoId)) return null;

  const lang = searchParams.get("lang") === "en" ? "en" : "zh";
  const start = parseWholeSeconds(searchParams.get("s"));
  const end = parseWholeSeconds(searchParams.get("e"));
  const hasValidRange = start !== null && end !== null && end > start;
  const rate = normalizeRate(searchParams.get("r"));

  return {
    videoId,
    lang,
    clip: hasValidRange ? { start, end, rate } : null,
  };
}

export function buildCanonicalUrl(parsed, origin = DEFAULT_ORIGIN) {
  const params = new URLSearchParams({ v: parsed.videoId });
  if (parsed.clip) {
    params.set("s", String(parsed.clip.start));
    params.set("e", String(parsed.clip.end));
    params.set("r", String(parsed.clip.rate));
  }
  if (parsed.lang === "en") {
    params.set("lang", "en");
  }
  return `${origin}/?${params.toString()}`;
}

export function isPreviewBot(userAgent) {
  return typeof userAgent === "string" && PREVIEW_BOT_RE.test(userAgent);
}

export function sanitizeExternalTitle(raw) {
  if (typeof raw !== "string") return null;
  const cleaned = raw.replace(/\s+/g, " ").trim();
  if (!cleaned) return null;
  if (cleaned.length <= MAX_TITLE_LENGTH) return cleaned;
  return `${cleaned.slice(0, MAX_TITLE_LENGTH - 1)}…`;
}

export function escapeHtmlAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

export function buildPreviewMeta(parsed, options = {}) {
  const copy = COPY[parsed.lang];
  const origin = options.origin || DEFAULT_ORIGIN;
  const url = buildCanonicalUrl(parsed, origin);
  const videoTitle = sanitizeExternalTitle(options.videoTitle);
  const image = options.image || {
    url: `https://i.ytimg.com/vi/${parsed.videoId}/hqdefault.jpg`,
    width: 480,
    height: 360,
  };

  let title = copy.defaultTitle;
  let description = copy.defaultDescription;

  if (parsed.clip) {
    const summary = formatClipSummary(
      parsed.clip.start,
      parsed.clip.end,
      parsed.clip.rate,
      parsed.lang,
    );
    title = videoTitle ? `${videoTitle}${copy.siteSuffix}` : copy.clipTitle(summary);
    description = copy.clipDescription(summary);
  } else if (videoTitle) {
    title = `${videoTitle}${copy.siteSuffix}`;
  }

  return {
    htmlLang: copy.htmlLang,
    title,
    description,
    url,
    imageUrl: image.url,
    imageWidth: image.width,
    imageHeight: image.height,
  };
}

export function buildDefaultPageMeta(pathname, lang, origin = DEFAULT_ORIGIN) {
  const safeLang = lang === "en" ? "en" : "zh";
  const copy = COPY[safeLang];
  const isAbout = pathname === "/about" || pathname === "/about/";
  const path = isAbout ? "/about" : "/";
  const query = safeLang === "en" ? "?lang=en" : "";

  return {
    htmlLang: copy.htmlLang,
    title: isAbout ? copy.aboutTitle : copy.defaultTitle,
    description: isAbout ? copy.aboutDescription : copy.defaultDescription,
    url: `${origin}${path}${query}`,
    imageUrl: `${origin}${copy.defaultOgImagePath}`,
    imageWidth: DEFAULT_OG_IMAGE_WIDTH,
    imageHeight: DEFAULT_OG_IMAGE_HEIGHT,
  };
}

async function resolveBestThumbnail(videoId, fetchImpl = fetch) {
  const fallback = {
    url: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
    width: 480,
    height: 360,
  };
  const maxresUrl = `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`;
  try {
    const res = await fetchImpl(maxresUrl, {
      method: "HEAD",
      signal: AbortSignal.timeout(EXTERNAL_FETCH_TIMEOUT_MS),
      cf: { cacheTtl: 86400, cacheEverything: true },
    });
    if (res.ok) {
      return { url: maxresUrl, width: 1280, height: 720 };
    }
  } catch {
    // Fall back to hqdefault.jpg on timeout or network error.
  }
  return fallback;
}

async function fetchVideoTitle(videoId, fetchImpl = fetch) {
  const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
    `https://www.youtube.com/watch?v=${videoId}`,
  )}&format=json`;
  try {
    const res = await fetchImpl(oembedUrl, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(EXTERNAL_FETCH_TIMEOUT_MS),
      cf: { cacheTtl: 86400, cacheEverything: true },
    });
    if (!res.ok) return null;
    const data = await res.json();
    return sanitizeExternalTitle(data?.title);
  } catch {
    return null;
  }
}

export function buildInjectedMetaTags(meta) {
  return [
    `<meta property="og:image" content="${escapeHtmlAttr(meta.imageUrl)}" />`,
    `<meta property="og:image:width" content="${escapeHtmlAttr(meta.imageWidth)}" />`,
    `<meta property="og:image:height" content="${escapeHtmlAttr(meta.imageHeight)}" />`,
    `<meta property="og:image:alt" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeHtmlAttr(meta.imageUrl)}" />`,
  ].join("\n    ");
}

export function rewriteHtmlResponse(originResponse, meta) {
  const headers = new Headers(originResponse.headers);
  headers.delete("content-length");
  headers.append("Vary", "User-Agent");

  const baseResponse = new Response(originResponse.body, {
    status: originResponse.status,
    statusText: originResponse.statusText,
    headers,
  });

  const injected = `\n    ${buildInjectedMetaTags(meta)}`;
  let injectedInPlace = false;

  return new HTMLRewriter()
    .on("html", {
      element(el) {
        el.setAttribute("lang", meta.htmlLang);
      },
    })
    .on("title", {
      element(el) {
        el.setInnerContent(meta.title);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", meta.title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", meta.description);
      },
    })
    .on('meta[property="og:url"]', {
      element(el) {
        el.setAttribute("content", meta.url);
        // Inject image tags right after og:url (top ~1 KB of <head>), well before
        // any large inlined font CSS that could push tags past crawler byte limits.
        el.after(injected, { html: true });
        injectedInPlace = true;
      },
    })
    .on('link[rel="canonical"]', {
      element(el) {
        el.setAttribute("href", meta.url);
      },
    })
    .on(
      'meta[property="og:image"], meta[property="og:image:width"], meta[property="og:image:height"], meta[property="og:image:alt"], meta[name="twitter:image"], meta[name="twitter:title"], meta[name="twitter:description"]',
      {
        element(el) {
          el.remove();
        },
      },
    )
    .on("head", {
      element(el) {
        el.onEndTag((endTag) => {
          if (!injectedInPlace) {
            endTag.before(`${injected}\n  `, { html: true });
          }
        });
      },
    })
    .transform(baseResponse);
}

export default {
  async fetch(request, env, ctx) {
    if (request.method !== "GET" && request.method !== "HEAD") {
      return fetch(request);
    }

    const url = new URL(request.url);
    const isHome = url.pathname === "/" || url.pathname === "";
    const isAbout = url.pathname === "/about" || url.pathname === "/about/";
    if (!isHome && !isAbout) {
      return fetch(request);
    }

    const parsed = isHome ? parseClipParams(url.searchParams) : null;
    if (!parsed) {
      const lang = url.searchParams.get("lang") === "en" ? "en" : "zh";
      // Static index.html already serves the default zh homepage metadata.
      if (isHome && lang === "zh") {
        return fetch(request);
      }

      try {
        const originResponse = await fetch(request);
        const contentType = originResponse.headers.get("content-type") || "";
        if (!originResponse.ok || !contentType.includes("text/html")) {
          return originResponse;
        }
        const meta = buildDefaultPageMeta(url.pathname, lang, url.origin);
        return rewriteHtmlResponse(originResponse, meta);
      } catch (error) {
        console.error(
          JSON.stringify({
            message: "og_default_rewrite_failed",
            pathname: url.pathname,
            lang,
            error: error instanceof Error ? error.message : String(error),
          }),
        );
        return fetch(request);
      }
    }

    const enrich = isPreviewBot(request.headers.get("user-agent"));

    try {
      const originPromise = fetch(request);
      const [originResponse, image, videoTitle] = enrich
        ? await Promise.all([
            originPromise,
            resolveBestThumbnail(parsed.videoId),
            fetchVideoTitle(parsed.videoId),
          ])
        : [await originPromise, undefined, null];

      const contentType = originResponse.headers.get("content-type") || "";
      if (!originResponse.ok || !contentType.includes("text/html")) {
        return originResponse;
      }

      const meta = buildPreviewMeta(parsed, {
        origin: url.origin,
        image,
        videoTitle,
      });

      return rewriteHtmlResponse(originResponse, meta);
    } catch (error) {
      console.error(
        JSON.stringify({
          message: "og_preview_rewrite_failed",
          videoId: parsed.videoId,
          error: error instanceof Error ? error.message : String(error),
        }),
      );
      return fetch(request);
    }
  },
};
