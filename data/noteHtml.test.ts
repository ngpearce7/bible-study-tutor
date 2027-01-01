// @vitest-environment jsdom
import { expect, test } from "vitest";
import { sanitizeEditorHtml } from "./noteHtml";
test("saved notes cannot execute event handlers or load external resources", () => {
  const result = sanitizeEditorHtml('<img src=x onerror=alert(1)><svg onload=alert(1)></svg><p onclick=alert(1) style="background-image:url(https://example.org/track);color:#123456">Safe <strong>note</strong></p><iframe srcdoc="evil"></iframe>');
  expect(result).not.toMatch(/onerror|onclick|onload|iframe|svg|img|url\(/);
  expect(result).toContain("<strong>note</strong>");
  expect(result).toContain("color:#123456");
});
test("supported note formatting and scripture colors remain", () => {
  const html = '<p><u>Observe</u> <mark>truth</mark><span data-scripture-color="#123456" style="color:#123456">John 1</span></p>';
  expect(sanitizeEditorHtml(html)).toBe(html);
});

test("Study quotes and chosen colours survive without editor interaction attributes", () => {
  const result = sanitizeEditorHtml('<blockquote><p><mark data-color="#dfe8cf"><span data-scripture-color="#215790">words</span></mark></p><p><cite tabindex="0" role="button" onclick="bad()">Psalm 23:3 · BSB</cite></p></blockquote>');
  expect(result).toContain('<cite>Psalm 23:3 · BSB</cite>');
  expect(result).toContain('data-color="#dfe8cf"');
  expect(result).toContain('data-scripture-color="#215790"');
  expect(result).not.toMatch(/onclick|tabindex|role/);
  expect(sanitizeEditorHtml('<mark data-color="url(bad)">x</mark>')).toBe("<mark>x</mark>");
});
