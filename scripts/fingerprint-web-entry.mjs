import { createHash } from "node:crypto";
import { readdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

// Metro can reuse a filename when only its lazy import URLs change. Resolve
// children first so a new nested screen also invalidates its parents and HTML preloads.
export function fingerprintWebEntry(distDir) {
  const prefix = "/_expo/static/js/web/";
  const bundleDir = join(distDir, prefix);
  const files = new Set(readdirSync(bundleDir).filter(name => name.endsWith(".js")));
  const entries = [...files].filter(name => name.startsWith("entry-"));
  if (entries.length !== 1) throw new Error(`Expected one entry bundle, found ${entries.length}`);
  const names = new Map();
  const visiting = new Set();

  function rewrite(text) {
    return text.replace(/\/_expo\/static\/js\/web\/([\w.-]+\.js)\b/g, (url, file) =>
      files.has(file) ? prefix + fingerprint(file) : url);
  }
  function fingerprint(file) {
    if (names.has(file)) return names.get(file);
    if (visiting.has(file)) throw new Error(`Circular web bundle reference: ${file}`);
    visiting.add(file);
    const path = join(bundleDir, file);
    const source = readFileSync(path, "utf8");
    const updated = rewrite(source);
    const hash = createHash("sha256").update(updated).digest("hex");
    const name = file.replace(/-[^-]+\.js$/, `-${hash}.js`);
    if (source !== updated) writeFileSync(path, updated);
    if (name !== file) renameSync(path, join(bundleDir, name));
    visiting.delete(file);
    names.set(file, name);
    return name;
  }

  const entry = fingerprint(entries[0]);
  let references = 0;
  function updateHtml(directory) {
    for (const file of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, file.name);
      if (file.isDirectory()) updateHtml(path);
      else if (file.name.endsWith(".html")) {
        const html = readFileSync(path, "utf8");
        if (html.includes(prefix + entries[0])) references++;
        let updated = rewrite(html);
        // Start fetching the runtime before parsing Expo's large inline stylesheet.
        const preload = `<link rel="preload" as="script" href="${prefix}${entry}">`;
        if (updated.includes(prefix + entry) && !updated.includes(preload)) {
          updated = updated.replace("<head>", "<head>" + preload);
        }
        if (html !== updated) writeFileSync(path, updated);
      }
    }
  }
  updateHtml(distDir);
  if (!references) throw new Error("No HTML references the entry bundle");
  return entry;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  console.log(`Fingerprinted web entry: ${fingerprintWebEntry(resolve("dist"))}`);
}
