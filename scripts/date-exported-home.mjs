import { readFileSync, writeFileSync } from "node:fs";
import { updateHistory } from "./seo/lastmod.mjs";

// Expo renders the homepage after it copies the public sitemap to dist.
const sitemap = readFileSync("dist/sitemap.xml", "utf8");
let home = readFileSync("dist/index.html", "utf8");
// Local Expo builds can omit the optional site URL. Use the public sitemap root.
if (!process.env.EXPO_PUBLIC_SITE_URL && !home.includes('rel="canonical"')) {
  const root = new URL(sitemap.match(/<loc>([^<]+)<\/loc>/)[1]).origin;
  home = home.replace("</head>", `<link rel="canonical" href="${root}/"/></head>`);
  writeFileSync("dist/index.html", home);
}
// Expo copies the root layout's robots tag onto generated utility routes.
for (const file of ["dist/+not-found.html", "dist/_sitemap.html"]) {
  const source = readFileSync(file, "utf8");
  const updated = source.replace(/(<meta[^>]*name="robots" content=")index, follow"/, '$1noindex, follow"');
  if (updated !== source) writeFileSync(file, updated);
}
const history = updateHistory([["/", home]]);
const entry = /(<loc>https?:\/\/[^/]+\/<\/loc>\s*<lastmod>)[^<]+/;
if (!entry.test(sitemap)) throw new Error("Missing homepage date in sitemap");
const updated = sitemap.replace(entry, (_, prefix) => prefix + history["/"].date);
if (updated !== sitemap) {
  writeFileSync("dist/sitemap.xml", updated);
  writeFileSync("public/sitemap.xml", updated);
}
