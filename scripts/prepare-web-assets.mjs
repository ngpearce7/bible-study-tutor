import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export function prepareWebAssets(root, plans) {
  const modules = join(root, "web-export-assets");
  const assets = join(root, "public", "web-export-assets");
  mkdirSync(modules, { recursive: true });
  // This directory contains only content-addressed output from this generator.
  rmSync(assets, { recursive: true, force: true });
  mkdirSync(assets, { recursive: true });
  function asset(name, extension, data) {
    const hash = createHash("sha256").update(data).digest("hex");
    const filename = name + "-" + hash + "." + extension;
    writeFileSync(join(assets, filename), data);
    return "/web-export-assets/" + filename;
  }

  // Many long plans repeat the same guidance across hundreds of readings.
  const guidanceIds = new Map();
  const guidance = [];
  const library = plans.map(({ days, ...metadata }) => ({
    ...metadata,
    days: days.map(({ day, title, reference, readerBook, readerChapter, studyReference, ...extra }) => {
      const text = JSON.stringify(extra);
      if (!guidanceIds.has(text)) {
        guidanceIds.set(text, guidance.length);
        guidance.push(extra);
      }
      return [day, title, reference, readerBook, readerChapter, studyReference, guidanceIds.get(text)];
    })
  }));
  const url = asset("reading-plans", "json", JSON.stringify({ library, guidance }));
  writeFileSync(join(modules, "readingPlanAsset.json"), JSON.stringify(url));

  if (process.env.EXPO_PUBLIC_PRIVATE_LOGIN_PILOT !== "enabled") return;
  // The pinned upstream ESM distribution embeds its Wasm binary as base64.
  // Preserve its generated bindings and initializer, supplying an HTTP Response
  // to the same initializer so Safari can stream and cache the original binary.
  const source = readFileSync(join(root, "node_modules/@serenity-kit/opaque/esm/index.js"), "utf8");
  const embedded = source.match(/function wasmData\(imports\)\{return _loadWasmModule\(0, null, '([A-Za-z0-9+/=]+)'\)\}/);
  const initializer = "module_or_path: wasmData()";
  if (!embedded || !source.includes(initializer)) throw Error("Unsupported OPAQUE package format");
  const binary = Buffer.from(embedded[1], "base64");
  if (!WebAssembly.validate(binary)) throw Error("Invalid OPAQUE WebAssembly asset");
  const wasmUrl = asset("opaque", "wasm", binary);
  const integrity = "sha256-" + createHash("sha256").update(binary).digest("base64");
  const wrapper = source.replace(embedded[0], "").replace(initializer,
    "module_or_path: fetch(" + JSON.stringify(wasmUrl) + ", { integrity: " + JSON.stringify(integrity) + " })");
  writeFileSync(join(modules, "opaque.js"), wrapper);
}
