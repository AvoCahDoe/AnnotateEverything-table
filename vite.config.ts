import path from "path";
import { writeFileSync } from "fs";
import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

const DEFAULT_SITE_URL = "https://annotate-everything-table.vercel.app";

function resolveSiteUrl(): string {
  const fromEnv = process.env.VITE_SITE_URL?.trim();
  if (fromEnv) return fromEnv.replace(/\/$/, "");
  const vercel = process.env.VERCEL_URL?.trim();
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, "")}`;
  return DEFAULT_SITE_URL;
}

function seoPlugin(siteUrl: string): Plugin {
  return {
    name: "seo-files",
    transformIndexHtml(html) {
      if (!siteUrl) {
        return html
          .replace(/<meta property="og:url"[^>]*>\n?/, "")
          .replace(/<link rel="canonical"[^>]*>\n?/, "")
          .replace(
            'content="__SITE_URL__/favicon.svg"',
            'content="/favicon.svg"',
          );
      }
      return html.replaceAll("__SITE_URL__", siteUrl);
    },
    closeBundle() {
      const dist = path.resolve(__dirname, "dist");
      const robots = siteUrl
        ? `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`
        : "User-agent: *\nAllow: /\n";
      writeFileSync(path.join(dist, "robots.txt"), robots);

      if (!siteUrl) return;

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${siteUrl}/</loc>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>
`;
      writeFileSync(path.join(dist, "sitemap.xml"), sitemap);
    },
  };
}

const siteUrl = resolveSiteUrl();

export default defineConfig({
  plugins: [react(), tailwindcss(), seoPlugin(siteUrl)],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 5173,
  },
});
