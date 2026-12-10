import { describe, expect, it } from "vitest";
import {
  buildCanonicalUrl,
  buildDefaultPageMeta,
  buildInjectedMetaTags,
  buildPreviewMeta,
  escapeHtmlAttr,
  isPreviewBot,
  parseClipParams,
  sanitizeExternalTitle,
} from "../../edge/cloudflare-worker/worker.js";

const ID = "lN8VK0qzKGw";

describe("edge Cloudflare Worker OG preview helpers", () => {
  it("parses valid clip links and rejects invalid or hostile video IDs", () => {
    expect(parseClipParams(new URLSearchParams(`v=${ID}&s=750&e=1050&r=2`))).toEqual({
      videoId: ID,
      lang: "zh",
      clip: { start: 750, end: 1050, rate: 2 },
    });

    for (const bad of ["", "short", "../../evil", `${ID}" onclick="x`, "bad<script>"]) {
      expect(parseClipParams(new URLSearchParams({ v: bad }))).toBeNull();
    }
  });

  it("drops unsafe or inverted clip ranges while still keeping valid videoId", () => {
    expect(parseClipParams(new URLSearchParams(`v=${ID}&s=1050&e=750&r=2`))).toEqual({
      videoId: ID,
      lang: "zh",
      clip: null,
    });

    expect(parseClipParams(new URLSearchParams(`v=${ID}&s=0&e=${"9".repeat(400)}`))).toEqual({
      videoId: ID,
      lang: "zh",
      clip: null,
    });
  });

  it("builds normalized canonical URLs without openExternalBrowser or edit noise", () => {
    const parsed = parseClipParams(
      new URLSearchParams(`v=${ID}&s=750&e=1050&r=2&openExternalBrowser=1&edit=1&utm_source=line`),
    );
    expect(parsed).not.toBeNull();
    expect(buildCanonicalUrl(parsed!)).toBe(`https://yt-clip.kylelu.com/?v=${ID}&s=750&e=1050&r=2`);
  });

  it("produces Chinese and English preview metadata with clip summary and optional title", () => {
    const zhParsed = parseClipParams(new URLSearchParams(`v=${ID}&s=750&e=1050&r=2`))!;
    const zhDefault = buildPreviewMeta(zhParsed);
    expect(zhDefault.title).toBe("重點片段 12:30–17:30（5分、2×）｜YT-clip");
    expect(zhDefault.imageUrl).toBe(`https://i.ytimg.com/vi/${ID}/hqdefault.jpg`);
    expect(zhDefault.url).toBe(`https://yt-clip.kylelu.com/?v=${ID}&s=750&e=1050&r=2`);

    const zhWithTitle = buildPreviewMeta(zhParsed, {
      videoTitle: '法師談 "AI" <短劇>',
      image: { url: `https://i.ytimg.com/vi/${ID}/maxresdefault.jpg`, width: 1280, height: 720 },
    });
    expect(zhWithTitle.title).toBe('法師談 "AI" <短劇>｜YT-clip');
    expect(zhWithTitle.description).toContain("12:30–17:30（5分、2×）");
    expect(zhWithTitle.imageWidth).toBe(1280);

    const injected = buildInjectedMetaTags(zhWithTitle);
    expect(injected).toContain(`content="https://i.ytimg.com/vi/${ID}/maxresdefault.jpg"`);
    expect(injected).toContain(`property="og:image:alt"`);
    expect(injected).toContain("法師談 &quot;AI&quot; &lt;短劇&gt;｜YT-clip");
    expect(injected).not.toContain("<短劇>");

    const enParsed = parseClipParams(new URLSearchParams(`v=${ID}&s=60&e=90&r=1&lang=en`))!;
    const enMeta = buildPreviewMeta(enParsed);
    expect(enMeta.htmlLang).toBe("en");
    expect(enMeta.title).toBe("YouTube Highlight 1:00–1:30 (30s) | YT-clip");
    expect(enMeta.url).toBe(`https://yt-clip.kylelu.com/?v=${ID}&s=60&e=90&r=1&lang=en`);
  });

  it("identifies LINE and social preview crawlers while ignoring regular browsers", () => {
    expect(isPreviewBot("facebookexternalhit/1.1;line-poker/1.0")).toBe(true);
    expect(isPreviewBot("Linespider/1.0")).toBe(true);
    expect(isPreviewBot("Twitterbot/1.0")).toBe(true);
    expect(isPreviewBot("Discordbot/2.0")).toBe(true);
    expect(isPreviewBot("curl/8.7.1")).toBe(true);
    expect(
      isPreviewBot(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false);
    expect(isPreviewBot(null)).toBe(false);
  });

  it("builds localized default page OG metadata for non-clip routes", () => {
    expect(buildDefaultPageMeta("/", "en")).toEqual({
      htmlLang: "en",
      title: "Share YouTube Highlights | YT-clip",
      description:
        "No sign-up, no download. Open the link and press play to watch the highlight of a YouTube video, then clip and share your own.",
      url: "https://yt-clip.kylelu.com/?lang=en",
      imageUrl: "https://yt-clip.kylelu.com/og-image-en.png",
      imageWidth: 1200,
      imageHeight: 630,
    });

    expect(buildDefaultPageMeta("/about", "zh")).toEqual({
      htmlLang: "zh-Hant-TW",
      title: "關於 YT-clip｜YouTube 片段分享",
      description:
        "YT-clip 是一個簡單的小工具：把 YouTube 影片的重點片段和倍速做成網址，讓忙碌的朋友直接看重點。",
      url: "https://yt-clip.kylelu.com/about",
      imageUrl: "https://yt-clip.kylelu.com/og-image.png",
      imageWidth: 1200,
      imageHeight: 630,
    });

    expect(buildDefaultPageMeta("/about", "en")).toEqual({
      htmlLang: "en",
      title: "About YT-clip | Share YouTube Highlights",
      description:
        "YT-clip is a small tool that turns the highlight of a YouTube video, with a playback speed, into a link busy friends can watch right away.",
      url: "https://yt-clip.kylelu.com/about?lang=en",
      imageUrl: "https://yt-clip.kylelu.com/og-image-en.png",
      imageWidth: 1200,
      imageHeight: 630,
    });
  });

  it("escapes HTML attribute characters and truncates overly long titles", () => {
    expect(escapeHtmlAttr(`a & "b" <c>`)).toBe("a &amp; &quot;b&quot; &lt;c&gt;");
    const long = sanitizeExternalTitle("  hello   " + "x".repeat(200));
    expect(long).not.toBeNull();
    expect(long!.length).toBeLessThanOrEqual(140);
    expect(long!.endsWith("…")).toBe(true);
  });
});
