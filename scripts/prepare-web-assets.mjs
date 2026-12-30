import { build } from "esbuild";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import subsetFont from "subset-font";

export async function prepareWebAssets(root, plans) {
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

  // Bundle the web client's imports together so auth and queries use one
  // React context. Leave React itself to Metro, shared with the rest of Expo.
  await build({
    stdin: { resolveDir: root, contents: `
      export { ConvexAuthProvider, useAuthActions, useConvexAuth } from "@convex-dev/auth/react";
      export { ConvexReactClient, useAction, useConvex, useMutation, usePaginatedQuery, useQuery } from "convex/react";
      export { anyApi, componentsGeneric, getFunctionName } from "convex/server";
    ` },
    bundle: true, platform: "browser", format: "esm", external: ["react"],
    define: { "process.env.NODE_ENV": '"production"' },
    outfile: join(modules, "cloud.js")
  });

  // Collect literal icon names (including menu and method definitions).
  // Unlisted dynamic glyphs fall back to the original public font in CSS.
  const vendor = join(root, "node_modules/@expo/vector-icons/build/vendor/react-native-vector-icons");
  const glyphs = JSON.parse(readFileSync(join(vendor, "glyphmaps/Ionicons.json"), "utf8"));
  // Ionicons assigns consecutive code points. Ship the names and the first
  // point, retaining the full map if a future font has gaps or aliases.
  const names = Object.keys(glyphs);
  const first = glyphs[names[0]];
  // Store each family once. Only use this representation when it rebuilds
  // the exact original ordering, including the single-variant logo glyphs.
  const families = names.filter(name => !/-(outline|sharp)$/.test(name));
  const variants = name => name.startsWith("logo-") ? [name] : [name, name+"-outline", name+"-sharp"];
  const rebuilt = families.flatMap(variants).sort();
  const iconMap = rebuilt.length === names.length &&
    rebuilt.every((name,i)=>name === names[i] && glyphs[name] === first + i)
    ? `Object.fromEntries(${JSON.stringify(families.join(" "))}.split(" ").flatMap(${variants.toString()}).sort().map((name,i)=>[name,${first}+i]))`
    : JSON.stringify(glyphs);
  writeFileSync(join(modules, "glyphs.js"), "export default " + iconMap + ";");
  const points = new Set();
  for (const dir of ["app", "components", "data"]) {
    for (const file of readdirSync(join(root, dir), { recursive: true })) {
      if (!/\.[jt]sx?$/.test(file) || file.includes(".test.")) continue;
      const source = readFileSync(join(root, dir, file), "utf8");
      for (const [, name] of source.matchAll(/["'`]([a-z0-9-]+)["'`]/g)) {
        if (Object.hasOwn(glyphs, name)) points.add(glyphs[name]);
      }
    }
  }
  const icons = await subsetFont(readFileSync(join(vendor, "Fonts/Ionicons.ttf")),
    String.fromCodePoint(...[...points].sort((a, b) => a - b)), { targetFormat: "woff2" });
  const hero = (width, quality) => sharp(join(root, "assets/home-hero.jpg"))
    .resize({ width, withoutEnlargement: true }).webp({ quality }).toBuffer();
  const media = {
    icons: asset("icons", "woff2", icons),
    hero: asset("home", "webp", await hero(1200, 78)),
    phoneHero: asset("home-mobile", "webp", await hero(720, 70))
  };
  writeFileSync(join(modules, "media.js"), "export const webMedia = " + JSON.stringify(media) + ";");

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
