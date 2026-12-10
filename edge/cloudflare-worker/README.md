# YT-clip Optional Cloudflare Worker (Social Link Previews)

This optional Cloudflare Worker sits in front of the static GitHub Pages deployment so link-preview crawlers that do not execute JavaScript (such as LINE, Threads, Facebook, X, Discord, and Telegram) display the YouTube video's thumbnail and clip summary when a share link (`/?v=...`) is pasted.

The YT-clip web app itself does **not** depend on this Worker. Forking the repo and deploying only to GitHub Pages continues to work with zero extra setup.

## What It Does

1. Passes through all non-root paths (`/assets/*`, `/about`, `/favicon.svg`, etc.) and requests without a valid 11-character YouTube `v` ID directly to the origin.
2. For root requests with a validated `v` parameter, streams the origin HTML through `HTMLRewriter` to update:
   - `og:image`, `og:image:width`, `og:image:height`, `twitter:image`
   - `og:url` and `canonical` (normalized to validated clip params so social preview caches do not collide across clips)
   - `<title>`, `description`, `og:title`, `og:description`, `twitter:title`, `twitter:description` (including clip range, length, and speed in Chinese or English)
3. For link-preview crawlers (LINE, Facebook, Threads, X, Discord, etc.), checks `maxresdefault.jpg` (1280×720, falling back to `hqdefault.jpg` 480×360) and optionally fetches the video title via YouTube's public oEmbed endpoint with a 1.5s timeout and 24-hour edge cache. Normal browsers skip these extra lookups to avoid adding latency.
4. Stores no user data, cookies, or database state.

## Recommended Cloudflare Dashboard Settings

- **DNS**: Set the `yt-clip` CNAME record to **Proxied** (orange cloud) and zone SSL/TLS mode to **Full** or **Full (Strict)**.
- **Exclude Static Assets**: Add `None` (disabled) Worker routes for static paths such as `yt-clip.kylelu.com/assets/*`, `yt-clip.kylelu.com/favicon.svg`, `yt-clip.kylelu.com/robots.txt`, and `yt-clip.kylelu.com/about*` so static files never consume Worker requests.
- **Fail Open**: On the Cloudflare Free plan, set the route's failure mode to **Fail Open** in the dashboard (Workers & Pages → Routes) so exceeding the daily request limit gracefully falls back to GitHub Pages instead of showing an error page.
