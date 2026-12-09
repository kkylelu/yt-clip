import fs from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const ABOUT_META = {
  title: "關於 YT-clip｜YouTube 片段分享",
  description:
    "YT-clip 是一個簡單的小工具：把 YouTube 影片的重點片段和倍速做成網址，讓忙碌的朋友直接看重點。",
  url: "https://yt-clip.kylelu.com/about",
};

function githubPagesStaticRoutes(): Plugin {
  let outDir = "dist";
  return {
    name: "github-pages-static-routes",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const indexPath = path.join(outDir, "index.html");
      if (!fs.existsSync(indexPath)) return;
      const indexHtml = fs.readFileSync(indexPath, "utf8");

      // Direct visits and refreshes on /about return HTTP 200 with page-specific metadata.
      const aboutHtml = indexHtml
        .replace(/<title>[^<]*<\/title>/, `<title>${ABOUT_META.title}</title>`)
        .replace(
          /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/,
          `<meta name="description" content="${ABOUT_META.description}" />`,
        )
        .replace(
          /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/,
          `<meta property="og:title" content="${ABOUT_META.title}" />`,
        )
        .replace(
          /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/,
          `<meta property="og:description" content="${ABOUT_META.description}" />`,
        )
        .replace(
          /<meta\s+property="og:url"\s+content="[^"]*"\s*\/?>/,
          `<meta property="og:url" content="${ABOUT_META.url}" />`,
        )
        .replace(
          /<link\s+rel="canonical"\s+href="[^"]*"\s*\/?>/,
          `<link rel="canonical" href="${ABOUT_META.url}" />`,
        );

      const aboutDir = path.join(outDir, "about");
      fs.mkdirSync(aboutDir, { recursive: true });
      fs.writeFileSync(path.join(aboutDir, "index.html"), aboutHtml, "utf8");

      // Fallback for unknown routes so the SPA renders the bilingual 404 screen.
      fs.writeFileSync(path.join(outDir, "404.html"), indexHtml, "utf8");

      // Disable Jekyll processing on GitHub Pages.
      fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");
    },
  };
}

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  plugins: [
    tanstackRouter({
      target: "react",
      autoCodeSplitting: true,
    }),
    react(),
    tailwindcss(),
    githubPagesStaticRoutes(),
  ],
});
