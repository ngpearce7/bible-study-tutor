import { afterEach, expect, test, vi } from "vitest";
import { fetchStudyCrossReferences, getStudyCrossReferences, loadStudyCrossReferences } from "./studyContext";
import { parseReaderJump } from "./readerNavigation";

vi.mock("react-native", () => ({ Platform: { OS: "web" } }));
afterEach(() => {
  vi.unstubAllGlobals();
});

test("combines curated and verse-specific links, excluding duplicates and other anchors", async () => {
  const fetch = vi.fn(async () =>
    Response.json({
      references: {
        "23:1": [{ r: "John 10:11-15" }, { r: "Psalms 80:1" }, { r: "Isaiah 40:11", a: "my shepherd" }],
        "23:2": [{ r: "Psalm 1:3" }],
      },
    }),
  );
  vi.stubGlobal("fetch", fetch);
  const links = await fetchStudyCrossReferences("Psalms 23:1", 12, new AbortController().signal);
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/bsb/Psalms.json?v="), expect.anything());
  expect(links.filter((x) => x.reference === "John 10:11-15")).toHaveLength(1);
  expect(links.filter((x) => x.reference.endsWith("80:1"))).toHaveLength(1);
  expect(links.at(-1)).toMatchObject({ reference: "Isaiah 40:11", anchor: "my shepherd" });
  expect(links.some((x) => x.reference === "Psalm 1:3")).toBe(false);
  expect(links.every((item) => parseReaderJump(item.reference)?.valid)).toBe(true);
});

test("preserves the Study fallback while allowing reader retry on asset failure", async () => {
  vi.stubGlobal("fetch", async () => new Response(null, { status: 503 }));
  const reference = "John 3:16";
  expect(await loadStudyCrossReferences(reference)).toEqual(getStudyCrossReferences(reference));
  await expect(fetchStudyCrossReferences(reference, 12, new AbortController().signal)).rejects.toThrow();
});
