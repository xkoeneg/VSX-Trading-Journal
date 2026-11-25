// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import {
  bodyImagePaths,
  countWords,
  htmlToText,
  previewHtmlOf,
  sanitizeHtml,
  serializeBody,
  stripHtml,
  toEditableHtml,
} from "@/lib/notebook-html";

describe("text", () => {
  it("strips tags, keeps words apart and counts them", () => {
    expect(stripHtml("<h3>Setup</h3><p>FVG&nbsp;and OB</p>")).toBe("Setup FVG and OB");
    expect(countWords("<p>one two</p><p>three</p>")).toBe(3);
    expect(countWords("<p><br></p>")).toBe(0);
  });
  it("keeps line breaks for export", () => {
    expect(htmlToText("<h3>A</h3><p>b &amp; c</p><p>d</p>")).toBe("A\nb & c\nd");
  });
});

describe("sanitizeHtml", () => {
  it("drops scripts, event handlers and javascript links", () => {
    const html =
      '<p onclick="x()">a</p><script>alert(1)</script><a href="javascript:alert(1)">b</a><img src="x" onerror="y()">';
    const clean = sanitizeHtml(html);
    expect(clean).not.toMatch(/script|onclick|onerror|javascript:/i);
    expect(clean).toContain("<p>a</p>");
  });
  it("escapes an old plain-text note and keeps its lines", () => {
    expect(toEditableHtml("a < b\nc")).toBe("a &lt; b<br>c");
  });
});

describe("pictures", () => {
  it("stores the path, not the temporary link", () => {
    const el = document.createElement("div");
    el.innerHTML =
      '<div class="notebook-image-block"><img data-path="u/1.png" src="https://signed/x"></div>';
    const html = serializeBody(el);
    expect(html).toContain('data-path="u/1.png"');
    expect(html).not.toContain("signed");
    expect(bodyImagePaths(html)).toEqual(["u/1.png"]);
  });
});

describe("previewHtmlOf", () => {
  it("keeps the formatting but drops pictures and makes checkboxes inert", () => {
    const html =
      '<h3>Plan</h3><div class="notebook-image-block"><img data-path="a"><button>x</button></div>' +
      '<div class="notebook-checklist-item"><input type="checkbox" checked><span>Wait for the sweep</span></div>';
    const out = previewHtmlOf(html);
    expect(out).toContain("<h3>Plan</h3>");
    expect(out).toContain("Wait for the sweep");
    expect(out).toContain("disabled");
    expect(out).not.toMatch(/<img|<button/);
  });
  it("is empty for a note with no text, and cuts very long notes", () => {
    expect(previewHtmlOf("<p><br></p>")).toBe("");
    const many = Array.from({ length: 30 }, (_, i) => `<p>line ${i}</p>`).join("");
    expect((previewHtmlOf(many).match(/<p>/g) ?? []).length).toBe(12);
  });
});
