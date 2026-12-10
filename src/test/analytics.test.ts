import { beforeEach, describe, expect, it } from "vitest";

import { isLineInAppBrowser, trackEvent } from "@/lib/analytics";

describe("analytics dataLayer helper", () => {
  beforeEach(() => {
    delete window.dataLayer;
  });

  it("initializes window.dataLayer and pushes structured events with environment metadata", () => {
    trackEvent({
      event: "yt_clip_share",
      method: "line",
      clip_duration_s: 104,
      rate: 1.5,
      lang: "zh",
    });

    expect(window.dataLayer).toHaveLength(1);
    expect(window.dataLayer?.[0]).toEqual({
      event: "yt_clip_share",
      method: "line",
      clip_duration_s: 104,
      rate: 1.5,
      lang: "zh",
      in_line_browser: false,
    });
  });

  it("appends to an existing dataLayer without overwriting prior GTM entries", () => {
    window.dataLayer = [{ event: "gtm.js" }];

    trackEvent({
      event: "yt_clip_screen_view",
      screen_name: "recipient",
      lang: "en",
      has_clip: true,
    });

    expect(window.dataLayer).toHaveLength(2);
    expect(window.dataLayer[0]).toEqual({ event: "gtm.js" });
    expect(window.dataLayer[1]).toMatchObject({
      event: "yt_clip_screen_view",
      screen_name: "recipient",
      lang: "en",
      has_clip: true,
    });
  });

  it("detects LINE in-app browser user agents accurately", () => {
    expect(
      isLineInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1 Line/14.12.0",
      ),
    ).toBe(true);
    expect(
      isLineInAppBrowser(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1",
      ),
    ).toBe(false);
  });
});
