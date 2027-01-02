// @vitest-environment jsdom
import { createElement as el } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { expect, test, vi } from "vitest";
import { StudyDraftPreview } from "../components/StudyDraftPreview";

vi.mock("react-native", () => vi.importActual("react-native-web"));

function preview(props: Parameters<typeof StudyDraftPreview>[0]) {
  const host = document.createElement("div");
  host.innerHTML = renderToStaticMarkup(el(StudyDraftPreview, props));
  return host;
}

test.each([false, true])(
  "draft comparison shows readable Scripture and separate notes without mutating drafts (dark %s)",
  (dark) => {
    const answer =
      '<p></p><blockquote><p><strong><em><span data-scripture-color="#10233b" style="color:rgb(16,35,59)">You are with me.</span></em></strong></p><p><cite>Psalm 23:4 · BSB</cite></p></blockquote><p>My&nbsp;note &amp; reflection<br>Next line.</p>';
    const copy = {
      answers: [
        { stepTitle: "Read", answer: "<p></p>" },
        { stepTitle: "Observe", answer },
      ],
      stepIndex: 1,
      methodState: { focusText: "My focus" },
      shareNote: "Separate thought",
      passageMarkups: [
        { label: "Notice", reference: "Psalm 23:4", note: "Verse note" },
      ],
    };
    const original = JSON.stringify(copy);
    const local = preview({ label: "This device", copy, dark });
    const saved = preview({
      label: "Saved copy",
      copy: {
        answers: [
          {
            stepTitle: "Observe",
            answer:
              '<p><span style="color:purple">Other writing</span></p>' + answer,
          },
        ],
      },
      dark,
    });
    for (const host of [local, saved]) {
      expect(host.textContent).toContain(
        "You are with me.\nPsalm 23:4 · BSB\n\nMy note & reflection\nNext line.",
      );
      expect(host.textContent).not.toMatch(
        /<p>|<span|data-scripture-color|rgb\(|<blockquote>/,
      );
      expect(host.textContent).toContain("Observe");
      expect(host.querySelector("[data-scripture-color]")).toBeNull();
    }
    expect(saved.textContent).toContain("Other writing");
    expect(local.textContent).not.toContain("Other writing");
    for (const value of [
      "Step 2 · 1 highlight",
      "My focus",
      "Separate thought",
      "Psalm 23:4 · Notice",
      "Verse note",
    ])
      expect(local.textContent).toContain(value);
    expect(JSON.stringify(copy)).toBe(original);
  },
);

test("plain comparisons, long writing, lists and escaped tags remain selectable text", () => {
  const long = "word ".repeat(6000) + "last";
  const host = preview({
    label: "Saved copy",
    dark: false,
    copy: {
      answers: [
        { answer: "2 < 3 and 5 > 4" },
        {
          answer:
            '<ol><li><p>One</p></li><li>Two</li></ol><p>&lt;img&gt; &#x2014; &#39;safe&#39;<img src="unused"></p>',
        },
        { answer: "<p>" + long + "</p>" },
      ],
    },
  });
  expect(host.textContent).toContain("2 < 3 and 5 > 4");
  expect(host.textContent).toContain("1. One");
  expect(host.textContent).toContain("2. Two");
  expect(host.textContent).toContain("<img> — 'safe'");
  expect(host.querySelector("img")).toBeNull();
  expect(host.textContent).toContain(long);
});

test("loading, deleted and empty drafts remain distinct", () => {
  const props = { label: "Saved copy", dark: false };
  expect(preview(props).textContent).toContain("Checking saved copy");
  expect(preview({ ...props, copy: null }).textContent).toContain(
    "completed or removed",
  );
  expect(
    preview({ ...props, copy: { answers: [{ answer: "<p>&nbsp;</p>" }] } })
      .textContent,
  ).toContain("No written responses");
});
