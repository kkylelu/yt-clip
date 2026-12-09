import { describe, expect, it } from "vitest";

import { buildShareUrl, formatLengthLabel, formatShortLength } from "@/lib/clip";
import { langSearch, readLang } from "@/lib/i18n";

describe("language", () => {
  it("is English only for ?lang=en and Chinese otherwise", () => {
    expect(readLang({ lang: "en" })).toBe("en");
    expect(readLang({})).toBe("zh");
    expect(readLang({ lang: "fr" })).toBe("zh");
    expect(langSearch({ lang: "en" })).toEqual({ lang: "en" });
    expect(langSearch({ lang: "<script>" })).toEqual({});
  });

  it("abbreviates quick lengths in English", () => {
    expect([10, 30, 60, 180, 300, 600].map((s) => formatShortLength(s, "en"))).toEqual([
      "10s",
      "30s",
      "1m",
      "3m",
      "5m",
      "10m",
    ]);
    expect(formatShortLength(80, "en")).toBe("1m20s");
    expect(formatShortLength(3900, "en")).toBe("1h5m");
    expect(formatShortLength(60)).toBe("1分");
    expect(formatLengthLabel(30, "en")).toBe("30 sec");
    expect(formatLengthLabel(180, "en")).toBe("3 min");
  });

  it("keeps the language in a share link only when it is English", () => {
    const clip = { videoId: "lN8VK0qzKGw", start: 750, end: 1050, rate: 2 };
    expect(
      buildShareUrl("https://yt-clip.kylelu.com/", clip, { external: false, lang: "en" }),
    ).toBe("https://yt-clip.kylelu.com/?v=lN8VK0qzKGw&s=750&e=1050&r=2&lang=en");
    expect(
      buildShareUrl("https://yt-clip.kylelu.com/", clip, { external: false, lang: "zh" }),
    ).toBe("https://yt-clip.kylelu.com/?v=lN8VK0qzKGw&s=750&e=1050&r=2");
  });
});
