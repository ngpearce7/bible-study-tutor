import { readFileSync, writeFileSync } from "node:fs";
import { updateHistory } from "./seo/lastmod.mjs";

// Expo renders the homepage after it copies the public sitemap to dist.
const home = readFileSync("dist/index.html", "utf8");
const history = updateHistory([["/", home]]);
const sitemap = readFileSync("dist/sitemap.xml", "utf8");
const entry = /(<loc>https?:\/\/[^/]+\/<\/loc>\s*<lastmod>)[^<]+/;
if (!entry.test(sitemap)) throw new Error("Missing homepage date in sitemap");
const updated = sitemap.replace(entry, (_, prefix) => prefix + history["/"].date);
if (updated !== sitemap) {
  writeFileSync("dist/sitemap.xml", updated);
  writeFileSync("public/sitemap.xml", updated);
}
