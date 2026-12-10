# YT-clip

[<kbd>&nbsp;繁體中文說明&nbsp;</kbd>](./README.zh-TW.md)

**Clip YouTube highlights and share the exact segment that matters.**

YT-clip is a mobile-first tool for sharing YouTube video highlights (available in Traditional Chinese and English). No sign-up, no downloads — pick a start time, end time, and playback speed, then share the link with family and friends.

Here, "clipping" sets a playback range on the original video — it **does not create or export a new video file**. Playback still runs in the official YouTube player.

[Try YT-clip](https://yt-clip.kylelu.com/?lang=en) · [About YT-clip](https://yt-clip.kylelu.com/about?lang=en)

![YT-clip User Journey: Paste a YouTube link, pick range and speed, share to LINE or copy link, recipient watches highlight, plus blocked-embed fallback and About page](./docs/images/yt-clip-user-journey-en.png)

## Why YT-clip?

Have you ever found a great YouTube video you wanted to share with family or friends, only to hold back because it was too long and you worried they wouldn't watch it?

The idea for YT-clip came from a YouTube talk in which a Buddhist teacher discussed AI short dramas. On Threads, many people wanted to forward it to their elders, but there was no highlight version, and downloading the video to edit it was a hassle.

Plenty of good content deserves to be seen; what was missing was a tool to quickly mark the highlight. So YT-clip was built to make sharing great moments effortless and save everyone time.

## How to Use

1. **Paste a video link**: Supports standard YouTube watch URLs, `youtu.be` short links, and Shorts.
2. **Choose the segment**: Type the start and end times, pull in the current playback position, or drag the range slider.
3. **Set length and speed**: Use quick length presets to set the duration, then choose a playback speed supported by the player.
4. **Preview the clip**: Check the range you are about to share.
5. **Share the link**: Use **Share** to open the system share sheet, or **Share to LINE** to pick a recipient; when your friend opens the link, they simply press play. If native sharing is not supported, it falls back to copying the URL.

Recipients don't need to sign up or reconfigure the timestamps. All clip settings live in the URL, so links restore across devices and browsers.

## Key Features

- **Flexible time input**: Accepts seconds, `mm:ss`, and `hh:mm:ss`; validates that the end time does not exceed the video's length once loaded.
- **Drag-to-select range**: Releasing the start handle previews from the new start; releasing the end handle previews the last few seconds before the end.
- **Quick clip length presets**: 10s, 30s, 1m, 3m, 5m, and 10m.
- **Playback speed sharing**: Defaults to 1×; only offers speeds of 1× and above reported as supported by the player, and displays the actual speed reported back.
- **Bounded playback and replay**: Uses the official API's `startSeconds` and `endSeconds` parameters rather than merely jumping back to the start.
- **Copy feedback and fallback**: Announces copy results with toast notifications; if copying fails, the URL remains available for manual selection.
- **Bilingual UI (Traditional Chinese & English)**: Switch languages using the globe icon in the top-right corner; English URLs carry `?lang=en` and preserve it when shared.
- **Light and dark themes**: Follows your system theme on first visit and toggles via the sun/moon icon in the top-right corner; only this manual appearance preference is stored on the device.
- **Link to the original video**: Open the original video on YouTube starting at the chosen timestamp.

## Share Link Example

Example clip for **12:30–17:30 at 2× speed**:

```text
https://yt-clip.kylelu.com/?v=lN8VK0qzKGw&s=750&e=1050&r=2
```

| Parameter               | Description                                                     |
| ----------------------- | --------------------------------------------------------------- |
| `v`                     | YouTube video ID                                                |
| `s`                     | Start time, in seconds                                          |
| `e`                     | End time, in seconds                                            |
| `r`                     | Preferred playback speed, e.g. `1.5` or `2`                     |
| `edit=1`                | Open the clip in the editor view                                |
| `lang=en`               | Use the English interface; defaults to Traditional Chinese      |
| `openExternalBrowser=1` | Parameter used by the LINE external-browser share link          |

Clip settings and language do not rely on `localStorage`, accounts, or a database; `localStorage` is used only for the manual theme preference.

## Playback and Usage Limitations

- **No autoplay**: Recipients must press play themselves; playback behavior may differ on mobile browsers and LINE's in-app browser.
- **Playback speed depends on the player**: The site requests the sender's preferred speed, but whether it applies depends on the player and environment. Viewers can always adjust speed via YouTube's native controls.
- **Respects YouTube restrictions**: Does not download, proxy, or re-upload videos, and does not bypass embed restrictions, regional blocks, or other viewing limits.
- **Original video fallback keeps start time only**: Returning to YouTube does not carry over the end time or playback speed.
- **Not a "most replayed" analyzer**: The waveform bars on the range slider are decorative only and do not represent view counts or popular timestamps; the official IFrame API does not expose that data.
- **LINE external-browser behavior requires real-device verification**: The external-browser variant appends `openExternalBrowser=1`; full verification on iPhone LINE in-app playback, external-browser handoff, and iPhone Safari still requires real-device testing rather than desktop checks.
- **Static-site link previews & optional edge layer**: Link-preview crawlers like LINE generally do not execute JavaScript, so a plain GitHub Pages static HTML file cannot vary thumbnails by `?v=`. The official `yt-clip.kylelu.com` deployment uses the optional open-source [Cloudflare Worker](edge/cloudflare-worker/) in this repository to rewrite Open Graph `<head>` tags with each video's thumbnail and clip summary; plain GitHub Pages forks remain 100% standalone and functional without it.

If the player reports `101`/`150`, the video does not allow embedding; `153` relates to origin identification / `Referer` rather than the creator blocking embeds. When a video cannot play, use the link to the original video.

## Tech Stack and Local Development

This project is built with React, TypeScript, TanStack Router, Vite, and Tailwind CSS, using the official YouTube IFrame Player API for playback. The app is a standalone static frontend and requires no backend services, login, database, paid APIs, or runtime AI.

Install dependencies and start the development server:

```sh
bun install
bun run dev
```

Run tests:

```sh
bun run test --maxWorkers=2
```

Official documentation:

- [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference)
- [LINE: Opening a URL in an external browser](https://developers.line.biz/en/docs/line-login/using-line-url-scheme/#opening-a-url-in-an-external-browser)

## Open Source, Privacy, and Security

This project's source code is released under the [MIT License](LICENSE). The license does not cover YouTube videos, thumbnails, or other third-party content; sharers must still respect original creators and YouTube's terms.

- The URL field only accepts allow-listed YouTube domains and valid video IDs — no arbitrary URL redirects or embeds. There is no AI model, so input text is never executed as AI prompts.
- There are no accounts or clip databases. Share URLs directly expose the video ID, start/end times, and playback speed — **anyone with the link can view them**, so do not treat URLs as private access control.
- The player and thumbnails are served by YouTube, and fonts by Google Fonts. Your browser makes network requests to these services, which may involve your IP address, referrer, and their cookie policies. Being a static site does not mean zero third-party data processing.
- Public contact emails, domains, and Git commit author metadata can be read by anyone; production access logs also depend on your hosting provider.

### Deployment (GitHub Pages & Self-Hosting)

Running `bun run build` outputs a standalone static site to `dist/`, including `about/index.html` (so direct visits and refreshes on `/about` return HTTP 200), `404.html`, `.nojekyll`, and `CNAME`.

This repository includes a GitHub Actions workflow ([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)) that runs typechecks, tests, and deploys `dist/` to GitHub Pages on every push to `main`.

- **Custom domain (`yt-clip.kylelu.com`)**: Kept in `public/CNAME` and served from root `/`. Point your DNS `CNAME` record for `yt-clip` to `kkylelu.github.io`, enable GitHub Pages with source **GitHub Actions**, and turn on **Enforce HTTPS**.
- **Optional: Per-video social thumbnails (Cloudflare Worker)**: If your custom domain uses Cloudflare DNS, you can optionally deploy [`edge/cloudflare-worker/`](edge/cloudflare-worker/README.md) with Cloudflare Proxy enabled so LINE, Threads, and other platforms display each clip's YouTube thumbnail and summary with zero database or server state.
- **Forking or deploying to a subpath** (e.g. `https://<user>.github.io/yt-clip/`): Remove or update `public/CNAME`, configure Vite `base` and TanStack Router `basepath`, and update the canonical/OG URLs accordingly.

## Feedback and Sharing

If you find YT-clip useful, feel free to share it with friends. Any suggestions or ideas are welcome at:

**[support@kylelu.com](mailto:support@kylelu.com)**
