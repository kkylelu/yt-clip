import { describe, expect, it } from "vitest";
import { clipFromSearch, parseYouTubeUrl, validateClipRange } from "@/lib/clip";

const ID = "lN8VK0qzKGw";

describe("untrusted clip input", () => {
  it("rejects deceptive hosts, credentials, ports and non-video paths", () => {
    for (const url of [
      `https://evil.test@youtube.com/watch?v=${ID}`,
      `https://youtube.com:8080/watch?v=${ID}`,
      `https://youtube.com/redirect?q=https://evil.test&v=${ID}`,
      `https://youtu.be/${ID}/extra`,
      `data:text/html,https://youtube.com/watch?v=${ID}`,
      `https://youtubе.com/watch?v=${ID}`,
    ]) {
      expect(parseYouTubeUrl(url)).toBeNull();
    }
  });

  it("drops unsafe timestamp numbers instead of prefilling infinity", () => {
    expect(parseYouTubeUrl(`https://youtu.be/${ID}?t=${"9".repeat(400)}`)).toEqual({
      videoId: ID,
    });
  });

  it("requires finite safe whole-second endpoints", () => {
    expect(validateClipRange(NaN, 163, null)).toBe("order");
    expect(validateClipRange(133, Infinity, null)).toBe("order");
    expect(validateClipRange(0, Number.MAX_SAFE_INTEGER + 1, null)).toBe("order");
  });

  it("never accepts an end beyond the actual video duration", () => {
    expect(validateClipRange(133, 164, 163.2)).toBe("beyond-duration");
  });

  it("validates IDs even when clipFromSearch receives a direct object", () => {
    expect(clipFromSearch({ v: "../../evil.test", s: 1, e: 2 })).toBeNull();
  });
});
