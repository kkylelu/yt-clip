import { describe, expect, it } from "vitest";
import {
  CLIP_LENGTH_PRESETS,
  SAMPLE_CLIP,
  buildLineShareUrl,
  buildShareUrl,
  buildYouTubeWatchUrl,
  clipFromSearch,
  defaultOgImageUrl,
  endFromLength,
  endPreviewStart,
  parseTimeInput,
  parseYouTubeUrl,
  readClipSearch,
  shareRateOptions,
  validateClipRange,
  videoThumbnailUrl,
} from "@/lib/clip";

const ID = "dQw4w9WgXcQ";

describe("homepage example", () => {
  it("uses the selected video from 12:30 for five minutes at 2×", () => {
    expect(SAMPLE_CLIP).toEqual({ videoId: "lN8VK0qzKGw", start: 750, end: 1050, rate: 2 });
    expect(buildShareUrl("https://yt-clip.kylelu.com/", SAMPLE_CLIP, { external: false })).toBe(
      "https://yt-clip.kylelu.com/?v=lN8VK0qzKGw&s=750&e=1050&r=2",
    );
  });
});

describe("parseYouTubeUrl", () => {
  it("accepts watch, youtu.be and Shorts links", () => {
    expect(parseYouTubeUrl(`https://www.youtube.com/watch?v=${ID}`)?.videoId).toBe(ID);
    expect(parseYouTubeUrl(`https://m.youtube.com/watch?v=${ID}&t=133s`)).toEqual({
      videoId: ID,
      startSeconds: 133,
    });
    expect(parseYouTubeUrl(`https://youtu.be/${ID}?si=abc`)?.videoId).toBe(ID);
    expect(parseYouTubeUrl(`youtube.com/shorts/${ID}`)?.videoId).toBe(ID);
  });

  it("rejects untrusted hosts and invalid IDs", () => {
    expect(parseYouTubeUrl(`https://evil.example/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeUrl(`https://youtube.com.evil.example/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeUrl(`https://youtube.com@evil.example/watch?v=${ID}`)).toBeNull();
    expect(parseYouTubeUrl(`javascript:alert(1)//youtu.be/${ID}`)).toBeNull();
    expect(parseYouTubeUrl("https://youtu.be/short")).toBeNull();
    expect(parseYouTubeUrl(`https://www.youtube.com/watch?v=${ID}"><script>`)).toBeNull();
  });
});

describe("parseTimeInput", () => {
  it("reads seconds, mm:ss and hh:mm:ss", () => {
    expect(parseTimeInput("133")).toBe(133);
    expect(parseTimeInput("2:13")).toBe(133);
    expect(parseTimeInput("0:02:43")).toBe(163);
    expect(parseTimeInput("1:02:03")).toBe(3723);
  });
  it("rejects malformed times", () => {
    expect(parseTimeInput("2:75")).toBeNull();
    expect(parseTimeInput("1:70:00")).toBeNull();
    expect(parseTimeInput("-5")).toBeNull();
    expect(parseTimeInput("abc")).toBeNull();
  });
});

describe("validateClipRange", () => {
  it("requires 0 ≤ start < end", () => {
    expect(validateClipRange(133, 163, null)).toBeNull();
    expect(validateClipRange(0, 1, null)).toBeNull();
    expect(validateClipRange(163, 163, null)).toBe("order");
    expect(validateClipRange(163, 133, null)).toBe("order");
  });
  it("flags an end beyond the video once the duration is known", () => {
    expect(validateClipRange(133, 163, 200)).toBeNull();
    expect(validateClipRange(133, 163, 150)).toBe("beyond-duration");
  });
});

describe("share links", () => {
  const clip = { videoId: ID, start: 133, end: 163, rate: 1.5 };

  it("carries video, start, end and speed in the URL", () => {
    expect(buildShareUrl("https://x.test/", clip, { external: false })).toBe(
      `https://x.test/?v=${ID}&s=133&e=163&r=1.5`,
    );
  });
  it("opens official LINE sharing with only the URL and intact clip settings", () => {
    const clipUrl = buildShareUrl("https://yt-clip.kylelu.com/", clip, { external: false });
    const url = new URL(buildLineShareUrl(clipUrl));
    expect(url.origin + url.pathname).toBe("https://line.me/R/share");
    expect(url.searchParams.get("text")).toBe(clipUrl);
    expect([...url.searchParams.keys()]).toEqual(["text"]);
  });
  it("external version keeps v, s, e, r and adds openExternalBrowser=1", () => {
    expect(buildShareUrl("https://x.test/", clip, { external: true })).toBe(
      `https://x.test/?v=${ID}&s=133&e=163&r=1.5&openExternalBrowser=1`,
    );
  });
  it("restores the same clip from the URL alone", () => {
    const url = new URL(buildShareUrl("https://x.test/", clip, { external: true }));
    const raw = Object.fromEntries(url.searchParams);
    expect(clipFromSearch(readClipSearch(raw))).toEqual(clip);
  });
  it("does not treat broken params as a clip", () => {
    expect(clipFromSearch(readClipSearch({ v: "nope", s: "1", e: "2" }))).toBeNull();
    expect(clipFromSearch(readClipSearch({ v: ID, s: "9", e: "2" }))).toBeNull();
    expect(clipFromSearch(readClipSearch({ v: ID, s: "1", e: "2", r: "abc" }))?.rate).toBe(1);
  });
  it("YouTube fallback carries only the start time", () => {
    expect(buildYouTubeWatchUrl(ID, 133)).toBe(`https://www.youtube.com/watch?v=${ID}&t=133s`);
  });
});

describe("video thumbnails", () => {
  it("uses the corresponding video cover for a validated ID", () => {
    expect(videoThumbnailUrl("lN8VK0qzKGw")).toBe(
      "https://i.ytimg.com/vi/lN8VK0qzKGw/hqdefault.jpg",
    );
  });

  it("does not create thumbnail URLs from missing or malicious video parameters", () => {
    expect(videoThumbnailUrl(undefined)).toBeNull();
    expect(videoThumbnailUrl("../../evil.example")).toBeNull();
    expect(videoThumbnailUrl('lN8VK0qzKGw"><script>')).toBeNull();
  });
});

describe("quick clip lengths", () => {
  it("offers 10 s, 30 s, 1, 3, 5 and 10 minutes", () => {
    expect([...CLIP_LENGTH_PRESETS]).toEqual([10, 30, 60, 180, 300, 600]);
  });
  it("sets the end to the start plus the chosen length", () => {
    expect(endFromLength(133, 30, null)).toBe(163);
    expect(endFromLength(133, 600, 3600)).toBe(733);
  });
  it("stops at the end of a video that is too short", () => {
    expect(endFromLength(133, 600, 300.4)).toBe(300);
    expect(endFromLength(300, 10, 300.4)).toBeNull();
  });
});

describe("shareRateOptions", () => {
  it("offers only 1× and faster from what the player reports", () => {
    expect(shareRateOptions([0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2], 1)).toEqual([
      1, 1.25, 1.5, 1.75, 2,
    ]);
  });

  it("offers 1× before the player reports any speed", () => {
    expect(shareRateOptions([], 1)).toEqual([1]);
  });

  it("keeps a slower speed that is already chosen", () => {
    expect(shareRateOptions([0.5, 1, 1.5], 0.5)).toEqual([0.5, 1, 1.5]);
  });
});

describe("endPreviewStart", () => {
  it("starts a few seconds before the dragged end", () => {
    expect(endPreviewStart(133, 163)).toBe(160);
  });

  it("never starts before the clip start or before 0", () => {
    expect(endPreviewStart(162, 163)).toBe(162);
    expect(endPreviewStart(null, 2)).toBe(0);
  });
});

describe("defaultOgImageUrl", () => {
  it("returns the localized 1200x630 default OG cover URL", () => {
    expect(defaultOgImageUrl("zh")).toBe("https://yt-clip.kylelu.com/og-image.png");
    expect(defaultOgImageUrl("en")).toBe("https://yt-clip.kylelu.com/og-image-en.png");
  });
});
