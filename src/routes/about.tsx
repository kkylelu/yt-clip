import { useEffect, useRef } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpRight, Github, Mail } from "lucide-react";

import { card, Shell, TopBar, topPill } from "@/components/clip/shared";
import { useLang, useT } from "@/hooks/use-lang";
import { trackEvent } from "@/lib/analytics";
import { DEFAULT_OG_IMAGE_HEIGHT, DEFAULT_OG_IMAGE_WIDTH, defaultOgImageUrl } from "@/lib/clip";
import { dictionaries, readLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

const CONTACT_EMAIL = "support@kylelu.com";

export const Route = createFileRoute("/about")({
  head: ({ match }) => {
    const lang = readLang(match.search);
    const t = dictionaries[lang].meta;
    const url = `https://yt-clip.kylelu.com/about${lang === "en" ? "?lang=en" : ""}`;
    const image = defaultOgImageUrl(lang);
    return {
      meta: [
        { title: t.aboutTitle },
        { name: "description", content: t.aboutDescription },
        { property: "og:title", content: t.aboutTitle },
        { property: "og:description", content: t.aboutDescription },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { property: "og:image", content: image },
        { property: "og:image:width", content: String(DEFAULT_OG_IMAGE_WIDTH) },
        { property: "og:image:height", content: String(DEFAULT_OG_IMAGE_HEIGHT) },
        { property: "og:image:alt", content: t.aboutTitle },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: t.aboutTitle },
        { name: "twitter:description", content: t.aboutDescription },
        { name: "twitter:image", content: image },
      ],
      links: [{ rel: "canonical", href: url }],
    };
  },
  component: About,
});

function About() {
  const lang = useLang();
  const t = useT();
  const lastScreenRef = useRef<string | null>(null);

  useEffect(() => {
    const key = `about:${lang}`;
    if (lastScreenRef.current === key) return;
    lastScreenRef.current = key;
    trackEvent({
      event: "yt_clip_screen_view",
      screen_name: "about",
      lang,
      has_clip: false,
    });
  }, [lang]);

  return (
    <Shell>
      <TopBar>
        <Link to="/" search={{}} className={topPill}>
          <ArrowLeft className="size-3.5" aria-hidden />
          <span>{t.backHome}</span>
        </Link>
      </TopBar>

      <section className={cn(card, "p-5")}>
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="min-w-0 font-display text-xl font-semibold">{t.about}</h1>
          <p className="shrink-0 text-[11px] font-medium text-clip-strong">{t.aboutTag}</p>
        </div>
        <div className="mt-4 space-y-3 text-sm leading-loose text-muted-foreground">
          {t.aboutParagraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        <a
          href="https://github.com/kkylelu/yt-clip"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 flex min-h-12 items-center justify-between gap-3 rounded-[16px] border border-border bg-background px-4 transition-colors hover:bg-secondary"
        >
          <span className="inline-flex min-w-0 items-center gap-2 text-sm font-medium">
            <Github className="size-4 shrink-0 text-subtle" aria-hidden />
            <span>{t.githubSource}</span>
          </span>
          <ArrowUpRight className="size-3.5 shrink-0 text-clip-strong" aria-hidden />
        </a>

        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="mt-3 flex min-h-12 items-center justify-between gap-3 rounded-[16px] border border-border bg-background px-4 transition-colors hover:bg-secondary"
        >
          <span className="inline-flex min-w-0 items-center gap-2 font-mono text-sm">
            <Mail className="size-4 shrink-0 text-subtle" aria-hidden />
            <span className="truncate">{CONTACT_EMAIL}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-clip-strong">
            <span>{t.feedback}</span>
            <ArrowUpRight className="size-3.5" aria-hidden />
          </span>
        </a>
      </section>

      <p className="px-2 text-center text-xs leading-relaxed text-subtle">{t.aboutFooter}</p>
    </Shell>
  );
}
