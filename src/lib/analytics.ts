// Thin, privacy-safe Google Tag Manager (dataLayer) helper for funnel & drop-off tracking.
// Never sends raw pasted URLs, video IDs or PII — only screen names, actions, timings and error codes.

import type { Lang } from "./i18n";

export type AnalyticsScreen = "home" | "editor" | "recipient" | "about";
export type PlayerSurface = "editor" | "recipient";

export type AnalyticsEvent =
  | {
      event: "yt_clip_screen_view";
      screen_name: AnalyticsScreen;
      lang: Lang;
      has_clip: boolean;
    }
  | {
      event: "yt_clip_try_sample";
      lang: Lang;
    }
  | {
      event: "yt_clip_paste_click";
      surface: "home" | "editor";
      result: "success" | "empty_or_denied" | "invalid_url";
      lang: Lang;
    }
  | {
      event: "yt_clip_video_loaded";
      source: "paste_button" | "manual_input" | "sample" | "url_param";
      had_start_timestamp: boolean;
      lang: Lang;
    }
  | {
      event: "yt_clip_input_error";
      error_type:
        | "invalid_url"
        | "invalid_start"
        | "invalid_end"
        | "end_before_start"
        | "end_beyond_duration";
      lang: Lang;
    }
  | {
      event: "yt_clip_range_set";
      method:
        "slider_start" | "slider_end" | "current_time_start" | "current_time_end" | "length_preset";
      preset_seconds?: number;
      range_valid: boolean;
    }
  | {
      event: "yt_clip_range_ready";
      clip_duration_s: number;
      rate: number;
      lang: Lang;
    }
  | {
      event: "yt_clip_rate_select";
      rate: number;
    }
  | {
      event: "yt_clip_preview_click";
      clip_duration_s: number;
      rate: number;
      player_ready: boolean;
    }
  | {
      event: "yt_clip_share";
      method: "line" | "native_share" | "clipboard_copy" | "manual_fallback" | "native_cancelled";
      clip_duration_s: number;
      rate: number;
      lang: Lang;
    }
  | {
      event: "yt_clip_preview_recipient_click";
      clip_duration_s: number;
      rate: number;
    }
  | {
      event: "yt_clip_player_ready";
      surface: PlayerSurface;
      video_duration_s: number | null;
    }
  | {
      event: "yt_clip_player_play";
      surface: PlayerSurface;
      preferred_rate: number;
      actual_rate: number | null;
      rate_matched: boolean;
    }
  | {
      event: "yt_clip_player_error";
      surface: PlayerSurface;
      error_code: number | "load_failed";
    }
  | {
      event: "yt_clip_recipient_action";
      action:
        | "replay"
        | "reapply_rate"
        | "copy_link"
        | "copy_link_failed"
        | "watch_original"
        | "clip_this"
        | "clip_new";
      lang: Lang;
    };

export type DataLayerPayload = AnalyticsEvent & {
  in_line_browser: boolean;
};

declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[];
  }
}

/** True when running inside LINE's in-app browser (a common source of embed/clipboard issues). */
export function isLineInAppBrowser(userAgent?: string): boolean {
  const ua = userAgent ?? (typeof navigator !== "undefined" ? navigator.userAgent : "");
  return /\bLine\//i.test(ua);
}

/** Pushes a structured event into GTM's `window.dataLayer`. Never throws or blocks the UI. */
export function trackEvent(payload: AnalyticsEvent): void {
  if (typeof window === "undefined") return;
  try {
    const dataLayer = (window.dataLayer = window.dataLayer || []);
    dataLayer.push({
      ...payload,
      in_line_browser: isLineInAppBrowser(),
    });
  } catch {
    // Analytics must never interrupt user interactions.
  }
}
