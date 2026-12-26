import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { onRequest } from "../../functions/_middleware.js";

const legacy = "https://bible-study-tutor.pages.dev";
const main = "https://biblestudytutor.org";
const run = url => onRequest({ request: new Request(url), next: () => new Response("static") });

test("only the production Pages alias redirects, preserving paths and parameters", async () => {
  for (const path of ["/", "/?tab=bible&passage=John%203%3A16", "/bible-study-methods/soap", "//other.example/?a=1&a=2"]) {
    const result = await run(legacy + path);
    assert.equal(result.status, 301);
    assert.equal(result.headers.get("location"), main + path);
  }
  for (const site of [main, "https://abc123.bible-study-tutor.pages.dev", "https://branch.bible-study-tutor.pages.dev", "http://localhost:8081"]) {
    assert.equal(await (await run(site + "/?tab=plans")).text(), "static");
  }
});

test("the recovery page and its script remain available on both origins", async () => {
  const routes = JSON.parse(readFileSync("public/_routes.json", "utf8"));
  assert.ok(routes.include.includes("/*"));
  assert.ok(routes.exclude.includes("/guest-recovery.js"));
  assert.ok(!routes.exclude.includes("/"));
  for (const site of [legacy, main]) {
    assert.equal(await (await run(site + "/guest-recovery")).text(), "static");
  }
  assert.match(readFileSync("public/guest-recovery.html", "utf8"), /name="robots" content="noindex/);
});

test("recovery never transfers a different profile or login credentials", async () => {
  const { JSDOM } = await import("jsdom");
  const page = readFileSync("public/guest-recovery.html", "utf8");
  const script = readFileSync("public/guest-recovery.js", "utf8");
  const create = (origin) => new JSDOM(page, { url: origin + "/guest-recovery", runScripts: "outside-only" }).window;
  const sender = create(legacy);
  const receiver = create(main);
  try {
    const key = "bible-study-tutor-client-key";
    const saved = "bible-study-tutor-bible-reading-plan-progress-profile-abc123";
    const other = "bible-study-tutor-bible-bookmarks-profile-other";
    const button = win => win.document.getElementById("action");
    sender.localStorage.setItem(key, "source");
    sender.localStorage.setItem(saved, "my plan");
    sender.localStorage.setItem(other, "private");
    sender.localStorage.setItem("auth-token", "private");
    const messages = [];
    const parent = { postMessage(data, target) { assert.equal(target, main); messages.push(data); } };
    const popup = { postMessage(data, target) { assert.equal(target, legacy); } };
    const send = (win, source, origin, data) => win.dispatchEvent(new win.MessageEvent("message", { source, origin, data }));
    sender.opener = parent;
    receiver.open = () => popup;
    sender.fetch = receiver.fetch = async () => Response.json({ status: "success", value: "abc123" });
    sender.eval(script);
    receiver.eval(script);
    await button(receiver).onclick();
    send(sender, parent, "https://untrusted.example", "guest-request");
    assert.equal(button(sender).hidden, true);
    send(sender, parent, main, "guest-request");
    assert.deepEqual(messages, ["guest-ready"]);
    await button(sender).onclick();
    const copy = messages[1];
    assert.equal(JSON.stringify(copy.entries), JSON.stringify([[saved, "my plan"]]));
    send(receiver, popup, "https://untrusted.example", copy);
    assert.equal(receiver.localStorage.length, 0);
    receiver.localStorage.setItem(key, "different");
    send(receiver, popup, legacy, copy);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(receiver.localStorage.getItem(key), "different");
    assert.equal(receiver.localStorage.getItem(saved), null);
    receiver.localStorage.clear();
    send(receiver, popup, legacy, copy);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(receiver.localStorage.getItem(key), "source");
    assert.equal(receiver.localStorage.getItem(saved), "my plan");
    assert.equal(receiver.localStorage.length, 2);
    assert.equal(sender.localStorage.getItem(saved), "my plan");
  } finally {
    sender.close();
    receiver.close();
  }
});

test("the main site returns only the connection country and never caches it", async () => {
  for (const country of ["AU", "GB", "XX", "T1", undefined]) {
    const request = new Request(main + "/api/visitor-country");
    request.cf = { country, city: "Private", latitude: 40 };
    const result = await onRequest({ request });
    assert.equal(result.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await result.json(), { country: ["AU", "GB"].includes(country) ? country : null });
  }
  assert.equal(await (await run("https://branch.bible-study-tutor.pages.dev/api/visitor-country")).text(), "static");
});
