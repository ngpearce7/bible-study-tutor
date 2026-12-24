import { spawnSync } from "node:child_process";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { checkHealth } from "./seo/health.mjs";

const dist = join(process.cwd(), "dist");
const files = new Set(readdirSync(dist, { recursive: true }));
const read = file => readFileSync(join(dist, file), "utf8");
const html = new Map();
for (const file of files) {
  if (!file.endsWith(".html")) continue;
  const path = file === "index.html" ? "/" : "/" + file.slice(0, -5).replaceAll("\\", "/");
  html.set(path, read(file));
}

const historyFile = "scripts/seo/lastmod.json";
// On pull requests HEAD is the test merge and its first parent is the target branch.
const ref = process.env.GITHUB_ACTIONS === "true" ? "HEAD^" : "HEAD";
const baseline = spawnSync("git", ["show", ref + ":" + historyFile], { encoding: "utf8" });
if (baseline.status !== 0) console.warn("No Git baseline available for the previous-date comparison.");
const report = checkHealth({
  html, sitemap: read("sitemap.xml"), robots: read("robots.txt"), redirects: read("_redirects"),
  history: JSON.parse(readFileSync(historyFile, "utf8")),
  previous: baseline.status === 0 ? JSON.parse(baseline.stdout) : {},
  asset: path => files.has(path.slice(1)) ? readFileSync(join(dist, path)) : null
});
console.log(`SEO health: ${report.pages} URLs, ${report.links} internal links, ${report.images} images, mean guide HTML ${report.average} bytes gzip.`);
for (const warning of report.warnings) console.warn("Review:", warning);
for (const error of report.errors) console.error("Error:", error);
console.log(`${report.errors.length} errors, ${report.warnings.length} warnings.`);
if (report.errors.length) process.exitCode = 1;
