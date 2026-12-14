import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fingerprintWebEntry } from "./fingerprint-web-entry.mjs";

test("a changed lazy-chunk URL changes the public entry URL even when Expo reuses its filename", () => {
  const root = mkdtempSync(join(tmpdir(), "reader-entry-test-"));
  try {
    const names = ["old-reader", "new-reader"].map((chunk, i) => {
      const dist = join(root, String(i));
      const bundles = join(dist, "_expo/static/js/web");
      mkdirSync(bundles, { recursive: true });
      mkdirSync(join(dist, "nested"));
      const bytes = `load('/_expo/static/js/web/${chunk}.js')`;
      writeFileSync(join(bundles, "entry-same.js"), bytes);
      const html = '<head></head><script src="/_expo/static/js/web/entry-same.js"></script>';
      writeFileSync(join(dist, "index.html"), html);
      writeFileSync(join(dist, "nested/index.html"), html);
      const name = fingerprintWebEntry(dist);
      assert.deepEqual(readdirSync(bundles), [name]);
      assert.equal(readFileSync(join(bundles, name), "utf8"), bytes);
      for (const page of ["index.html", "nested/index.html"]) {
        assert.equal(readFileSync(join(dist, page), "utf8"), html.replace("entry-same.js", name).replace("<head>", `<head><link rel="preload" as="script" href="/_expo/static/js/web/${name}">`));
      }
      assert.equal(fingerprintWebEntry(dist), name);
      return name;
    });
    assert.notEqual(names[0], names[1]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("a nested journal change refreshes the index, its HTML preload and the entry", () => {
  const root = mkdtempSync(join(tmpdir(), "nested-web-test-"));
  try {
    const prefix = "/_expo/static/js/web/";
    const builds = ["previous", "simplified"].map(screen => {
      const dist = join(root, screen);
      const bundles = join(dist, prefix);
      mkdirSync(bundles, { recursive: true });
      writeFileSync(join(bundles, "JournalPrivacy-same.js"), screen);
      writeFileSync(join(bundles, "index-same.js"), prefix + "JournalPrivacy-same.js");
      writeFileSync(join(bundles, "entry-same.js"), prefix + "index-same.js");
      const page = join(dist, "index.html");
      writeFileSync(page, `<link href="${prefix}index-same.js"><script src="${prefix}entry-same.js"></script>`);
      const entry = fingerprintWebEntry(dist);
      const index = readFileSync(join(bundles, entry), "utf8");
      const journal = readFileSync(join(dist, index), "utf8");
      assert.equal(readFileSync(join(dist, journal), "utf8"), screen);
      assert.equal(readFileSync(page, "utf8"), `<link href="${index}"><script src="${prefix}${entry}"></script>`);
      assert.equal(fingerprintWebEntry(dist), entry);
      return { entry, index, journal };
    });
    for (const key of ["entry", "index", "journal"]) assert.notEqual(builds[0][key], builds[1][key]);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
