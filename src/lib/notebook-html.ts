/*
 * Everything about a note's HTML that does not need React: cleaning it, turning it into text and
 * finding its pictures. The editor works on a live contentEditable; this is what goes in and out.
 */

export const looksLikeHtml = (s: string) => /<[a-z][\s\S]*>/i.test(s);

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const BLOCK_END = /<\/(p|div|h[1-6]|li|blockquote|tr)>|<br\s*\/?>/gi;

const decode = (s: string) =>
  s
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&");

/** The text of a note on one line (for search, previews and the word count). */
export const stripHtml = (html: string) =>
  decode(html.replace(BLOCK_END, " ").replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();

/** The text of a note with a line break after each block (for Export and Copy). */
export const htmlToText = (html: string) =>
  decode(html.replace(BLOCK_END, "\n").replace(/<[^>]*>/g, ""))
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

export const countWords = (html: string) => {
  const t = stripHtml(html);
  return t === "" ? 0 : t.split(/\s+/).length;
};

const DROP = ["script", "style", "iframe", "object", "embed", "link", "meta", "form", "svg"];

/**
 * Cleans a note's HTML before it goes into the editor or a print window: drops scripts and embeds,
 * every `on…` attribute and any `javascript:` link. Notes are the user's own, so this is a seatbelt
 * (an import or a pasted page must never run code), not a full sanitizer.
 */
export function sanitizeHtml(html: string): string {
  if (!looksLikeHtml(html)) return html;
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  doc.body.querySelectorAll(DROP.join(",")).forEach((n) => n.remove());
  doc.body.querySelectorAll("*").forEach((el) => {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim().toLowerCase();
      if (name.startsWith("on")) el.removeAttribute(attr.name);
      else if ((name === "href" || name === "src") && value.startsWith("javascript:"))
        el.removeAttribute(attr.name);
    }
  });
  return doc.body.innerHTML;
}

/** What the editor shows for a stored body: plain text from an old note is escaped and keeps its line breaks. */
export const toEditableHtml = (body: string) =>
  sanitizeHtml(looksLikeHtml(body) ? body : escapeHtml(body).replace(/\n/g, "<br>"));

/** The HTML to store: the pictures keep their `data-path` but lose their temporary `src` link. */
export function serializeBody(root: HTMLElement): string {
  const copy = root.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("img[data-path]").forEach((img) => img.removeAttribute("src"));
  return copy.innerHTML;
}

/** The storage paths of every picture a body uses. */
export function bodyImagePaths(html: string): string[] {
  const out = new Set<string>();
  for (const m of html.matchAll(/data-path="([^"]+)"/g)) if (m[1]) out.add(m[1]);
  return [...out];
}

/**
 * A note as a small read-only preview for its card: the formatting stays (headings, lists, quotes,
 * checklists as disabled boxes) but pictures and buttons are dropped (the card shows the first
 * picture as its cover) and only the first dozen blocks are kept.
 */
export function previewHtmlOf(body: string): string {
  if (stripHtml(body) === "") return "";
  const doc = new DOMParser().parseFromString(`<body>${toEditableHtml(body)}</body>`, "text/html");
  doc.body.querySelectorAll(".notebook-image-block, img, button").forEach((n) => n.remove());
  doc.body.querySelectorAll("input").forEach((i) => i.setAttribute("disabled", ""));
  doc.body
    .querySelectorAll("[contenteditable]")
    .forEach((n) => n.removeAttribute("contenteditable"));
  [...doc.body.children].slice(12).forEach((n) => n.remove());
  return doc.body.innerHTML;
}
