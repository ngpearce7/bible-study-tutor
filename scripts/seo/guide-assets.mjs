import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { transformSync } from "esbuild";
import sharp from "sharp";

// Only generated, content-addressed files go under the immutable cache rule.
export async function prepareGuideAssets(publicDir, handouts) {
  const dir = join(publicDir, "guide-assets");
  mkdirSync(dir, { recursive: true });
  const previous = new Set(readdirSync(dir));
  function publish(name, extension, bytes) {
    const hash = createHash("sha256").update(bytes).digest("hex");
    const file = `${name}-${hash}.${extension}`;
    if (!previous.delete(file)) writeFileSync(join(dir, file), bytes);
    return "/guide-assets/" + file;
  }

  const css = name => readFileSync(new URL(`./${name}.css`, import.meta.url), "utf8");
  function stylesheet(name, sources) {
    const { code } = transformSync(sources.map(css).join("\n"), {
      loader: "css", minifyWhitespace: true, charset: "utf8"
    });
    return publish(name, "css", code);
  }
  const styles = stylesheet("guide", ["public-guide", "guide-previews", "public-practice", "public-navigation"]);
  // The worksheet print rules hide other sections. Load only on printable pages.
  const worksheet = stylesheet("worksheet", ["worksheet"]);
  const previews = {};
  await Promise.all(handouts.map(async key => {
    const png = join(publicDir, "downloads", key + ".png");
    const webp = await sharp(png).webp({ lossless: true }).toBuffer();
    previews[key] = publish(key, "webp", webp);
  }));
  for (const file of previous) {
    if (/^[a-z]+-[a-f0-9]{64}\.(css|webp)$/.test(file)) unlinkSync(join(dir, file));
  }
  return { styles, worksheet, previews };
}
