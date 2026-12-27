import { expect, test } from "vitest";
import { findResources, resourceDomain, resources } from "./resources";

test("the featured atlas belongs to the same library as the filtered cards", () => {
  const all = findResources("All resources", "");
  expect(new Set(all.map(item => item.path)).size).toBe(16);
  expect(new Set(all.map(item => item.image)).size).toBe(16);
  const featured = all.filter(item => "featured" in item && item.featured);
  expect(featured.map(item => item.path)).toEqual(["https://www.anselm-project.com/atlas/"]);
  expect(findResources("External tools", "maps")).toEqual(featured);
  expect(findResources("Study guides", "atlas")).toEqual([]);
});

test("each resource belongs to exactly one filter and shows its destination domain", () => {
  const tools = findResources("External tools", "");
  const internal = [...findResources("Study guides", ""), ...findResources("Printables", "")];
  expect(tools).toHaveLength(7);
  expect(internal).toHaveLength(9);
  for (const item of resources) {
    expect(resourceDomain(item.path)).toBe(new URL(item.path, "https://biblestudytutor.org").hostname.replace(/^www\./, ""));
    expect(item.path.startsWith("https://")).toBe(item.category === "External tools");
  }
});

test("search combines categories, descriptions, keywords and domains", () => {
  expect(findResources("Printables", "  small GROUP worksheet ")[0].title).toBe("Small groups and churches");
  expect(findResources("External tools", "Greek Hebrew")).toContainEqual(expect.objectContaining({ title: "STEP Bible" }));
  expect(findResources("All resources", "bibleproject.com")[0].title).toBe("BibleProject book guides");
  expect(findResources("All resources", "memorization")[0].title).toBe("Scripture memorisation");
  expect(findResources("All resources", "zzzz")).toEqual([]);
});
