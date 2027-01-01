// @vitest-environment jsdom
import { afterEach, expect, test } from "vitest";
import { noteThemeCss, scriptureDisplayColor, scripturePalette, normalizeScriptureColor } from "./noteTheme";

afterEach(() => { document.head.innerHTML = ""; document.body.innerHTML = ""; });

function editorFixture() {
  const style = document.createElement("style");
  style.textContent = noteThemeCss;
  document.head.append(style);
  document.body.innerHTML = `<div class="bst-note-theme-light"><div class="bst-note-editor"><span data-scripture-color="#241d19" style="color:#241d19"><em>Saved Scripture</em></span></div></div>`;
  return { wrapper: document.body.firstElementChild!, editor: document.querySelector(".bst-note-editor")!, span: document.querySelector("span")! };
}

test("switching themes changes displayed ink without changing saved formatting", () => {
  const { wrapper, editor, span } = editorFixture();
  const original = editor.innerHTML;
  expect(getComputedStyle(span).color).toBe("rgb(36, 29, 25)");
  wrapper.className = "bst-note-theme-dark";
  expect(getComputedStyle(span).color).toBe("rgb(247, 237, 220)");
  expect(editor.innerHTML).toBe(original);
  wrapper.className = "bst-note-theme-light";
  expect(getComputedStyle(span).color).toBe("rgb(36, 29, 25)");
});

test("legacy RGB colours get the same dark display counterpart", () => {
  const { wrapper, span } = editorFixture();
  span.setAttribute("data-scripture-color", "rgb(36, 29, 25)");
  wrapper.className = "bst-note-theme-dark";
  expect(getComputedStyle(span).color).toBe("rgb(247, 237, 220)");
});

test("text on pastel highlights remains dark in dark mode", () => {
  const { wrapper, editor } = editorFixture();
  wrapper.className = "bst-note-theme-dark";
  editor.innerHTML = `<mark style="background-color:#f4dfb6"><span data-scripture-color="#241d19" style="color:#241d19">Highlighted Scripture</span></mark>`;
  expect(getComputedStyle(editor.querySelector("span")!).color).toBe("rgb(36, 29, 25)");
});

test("palette choices preserve light colours and unknown colours", () => {
  for (const color of ["#241d19", "#a04734", "#39452e", "#9a6a1f"]) {
    expect(scriptureDisplayColor(color, false)).toBe(color);
    expect(scriptureDisplayColor(color, true)).not.toBe(color);
  }
  expect(scriptureDisplayColor("#123456", true)).toBe("#123456");
});

test("each Scripture setting selects a single distinct colour in both themes", () => {
  for (const dark of [false, true]) {
    const swatches = scripturePalette.map(item => scriptureDisplayColor(item.value, dark));
    expect(new Set(swatches).size).toBe(4);
  }
  for (const option of scripturePalette) {
    for (const saved of [option.value, ...option.legacy]) {
      expect(scripturePalette.filter(item => item.value === normalizeScriptureColor(saved))).toEqual([option]);
    }
  }
  expect(normalizeScriptureColor("#10233b")).toBe(scripturePalette[0].value);
  expect(normalizeScriptureColor("unknown")).toBe(scripturePalette[0].value);
});

test("notebook colours adapt for dark mode without changing saved selections", async () => {
  const { notebookColourCss } = await import("./noteTheme");
  const html = '<mark data-color="#dfe8cf"><span data-scripture-color="#215790">word</span></mark>';
  const style = document.createElement("style");
  style.textContent = noteThemeCss + notebookColourCss(html,true);
  document.head.append(style);
  document.body.innerHTML = '<div class="bst-note-theme-dark"><div class="bst-note-editor">'+html+'</div></div>';
  expect(getComputedStyle(document.querySelector("mark")!).backgroundColor).toBe("rgb(34, 84, 57)");
  expect(getComputedStyle(document.querySelector("span")!).color).toBe("rgb(255, 255, 255)");
  expect(document.querySelector(".bst-note-editor")!.innerHTML).toBe(html);
  expect(notebookColourCss('<span data-scripture-color="red}body{display:none">',true)).toBe("");
});
