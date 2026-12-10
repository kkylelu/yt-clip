import { useCallback, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";

import { ClipEditor, type EditorDraft } from "@/components/clip/ClipEditor";
import { ClipShareView } from "@/components/clip/ClipShareView";
import { dictionaries, readLang } from "@/lib/i18n";
import {
  DEFAULT_OG_IMAGE_HEIGHT,
  DEFAULT_OG_IMAGE_WIDTH,
  clipFromSearch,
  defaultOgImageUrl,
  readClipSearch,
  videoThumbnailUrl,
  type ClipSearch,
} from "@/lib/clip";

// No external lookup: derive the cover from validated search parameters.
// Query-specific crawler previews require a host that renders the route head;
// a generic static index.html cannot vary its initial metadata by query string.
export const Route = createFileRoute("/")({
  validateSearch: (search: Record<string, unknown>): ClipSearch => readClipSearch(search),
  head: ({ match }) => {
    const lang = readLang(match.search);
    const videoImage = videoThumbnailUrl(match.search.v);
    const image = videoImage ?? defaultOgImageUrl(lang);
    const { homeTitle: TITLE, homeDescription: DESCRIPTION } = dictionaries[lang].meta;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(match.search)) {
      if (value !== undefined) params.set(key, String(value));
    }
    const query = params.toString();
    const url = `https://yt-clip.kylelu.com/${query ? `?${query}` : ""}`;
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESCRIPTION },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: DESCRIPTION },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        ...(!videoImage
          ? [
              { property: "og:image:width", content: String(DEFAULT_OG_IMAGE_WIDTH) },
              { property: "og:image:height", content: String(DEFAULT_OG_IMAGE_HEIGHT) },
            ]
          : []),
        { property: "og:image:alt", content: TITLE },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: TITLE },
        { name: "twitter:description", content: DESCRIPTION },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: Index,
});

function Index() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const sharedClip = clipFromSearch(search);
  const current = useRef(search);
  current.current = search;

  // Mirrors the editor draft into the URL so a reload or another device restores it.
  const onDraftChange = useCallback(
    (draft: EditorDraft) => {
      const next: ClipSearch = {};
      if (draft.videoId) {
        next.edit = "1";
        next.v = draft.videoId;
        if (draft.start !== null) next.s = draft.start;
        if (draft.end !== null) next.e = draft.end;
        next.r = draft.rate;
      }
      const now = current.current;
      const same =
        now.v === next.v &&
        now.s === next.s &&
        now.e === next.e &&
        (now.r ?? (next.v ? undefined : next.r)) === next.r &&
        now.edit === next.edit;
      if (same) return;
      void navigate({ to: ".", search: next, replace: true, resetScroll: false });
    },
    [navigate],
  );

  if (sharedClip && !search.edit) return <ClipShareView clip={sharedClip} />;
  return <ClipEditor initial={search} onDraftChange={onDraftChange} />;
}
