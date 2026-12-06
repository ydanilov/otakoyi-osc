/**
 * The rules of the checks overlay, as pure functions (unit-tested in rules.test.ts). The DOM
 * scanning lives in checks.ts; everything that decides pass or fail lives here.
 *
 * Sources: WCAG 2.2 (1.4.3 Contrast, 2.5.8 Target Size), Apple HIG (44 pt hit targets), and the
 * design system's own Guidelines › Content (sentence case, verbs on buttons, the ellipsis rule).
 */

export type Severity = "error" | "warn" | "info";
export type Category = "Accessibility" | "Design system" | "Content" | "Layout";

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

/** `rgb()` / `rgba()` (what getComputedStyle returns) or `#rgb` / `#rrggbb`. */
export function parseColor(s: string): Rgba | null {
  const v = s.trim().toLowerCase();
  if (v === "transparent") return { r: 0, g: 0, b: 0, a: 0 };
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(v);
  if (hex) {
    let h = hex[1]!;
    if (h.length === 3) h = h.replace(/./g, (c) => c + c);
    return {
      r: parseInt(h.slice(0, 2), 16),
      g: parseInt(h.slice(2, 4), 16),
      b: parseInt(h.slice(4, 6), 16),
      a: h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1,
    };
  }
  const fn = /^rgba?\(([^)]+)\)$/.exec(v);
  if (!fn) return null;
  const parts = fn[1]!.split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const [r, g, b] = parts.slice(0, 3).map(Number) as [number, number, number];
  const a =
    parts[3] === undefined
      ? 1
      : parts[3].endsWith("%")
        ? parseFloat(parts[3]) / 100
        : Number(parts[3]);
  return [r, g, b, a].some(Number.isNaN) ? null : { r, g, b, a };
}

export const toHex = (c: Rgba) =>
  `#${[c.r, c.g, c.b].map((x) => Math.round(x).toString(16).padStart(2, "0")).join("")}`.toUpperCase();

/** `top` composited over an opaque `bottom`. */
export function blend(top: Rgba, bottom: Rgba): Rgba {
  const a = top.a;
  return {
    r: top.r * a + bottom.r * (1 - a),
    g: top.g * a + bottom.g * (1 - a),
    b: top.b * a + bottom.b * (1 - a),
    a: 1,
  };
}

/** WCAG relative luminance. */
export function luminance(c: Rgba): number {
  const ch = (x: number) => {
    const s = x / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(c.r) + 0.7152 * ch(c.g) + 0.0722 * ch(c.b);
}

/** WCAG contrast ratio, 1–21. */
export function contrast(a: Rgba, b: Rgba): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** WCAG large text: ≥ 24 px, or ≥ 18.66 px bold. Needs 3:1 instead of 4.5:1. */
export const isLargeText = (px: number, weight: number) =>
  px >= 24 || (px >= 18.66 && weight >= 700);
export const contrastMinimum = (px: number, weight: number) => (isLargeText(px, weight) ? 3 : 4.5);

/** Hit target: under 24 pt fails WCAG 2.5.8 (AA); under 44 pt misses the HIG / DS minimum. */
export function targetSeverity(w: number, h: number, min = 44): Severity | null {
  const side = Math.min(w, h);
  if (side < 24) return "error";
  if (side < min) return "warn";
  return null;
}

/** Same colour within `tol` per channel (alpha ignored: token colours are used with opacity). */
export const sameRgb = (a: Rgba, b: Rgba, tol = 2) =>
  Math.abs(a.r - b.r) <= tol && Math.abs(a.g - b.g) <= tol && Math.abs(a.b - b.b) <= tol;

export const inPalette = (c: Rgba, palette: Rgba[]) => palette.some((p) => sameRgb(c, p));

export interface CopyIssue {
  rule: string;
  message: string;
  severity: Severity;
}

/** Words that stay capitalised inside a sentence-case label. */
const KEEP_CAPS =
  /^(PIN|QR|OSC|DEMO|ID|URL|FPS|HDMI|iPad|iPhone|Wi-Fi|TouchDesigner|Otakoyi|[A-Z]{2,}|\d.*)$/;

/**
 * Copy rules for one visible string. `role` is the element's role: button, tab and link labels get
 * the sentence-case rule (body text and headings may contain names).
 */
export function copyIssues(text: string, role: string | null): CopyIssue[] {
  const out: CopyIssue[] = [];
  const t = text.trim();
  if (!t) return out;
  if (/\.\.\./.test(t))
    out.push({
      rule: "Ellipsis",
      severity: "warn",
      message: `Use the ellipsis character “…”, not three dots: “${t}”.`,
    });
  if (/ {2,}/.test(text.replace(/^\s+|\s+$/g, "")))
    out.push({ rule: "Spacing", severity: "warn", message: `Double space in “${t}”.` });
  if (/\b(lorem ipsum|todo|tbd|fixme|xxx+|placeholder)\b/i.test(t))
    out.push({
      rule: "Placeholder copy",
      severity: "error",
      message: `Placeholder text on screen: “${t}”.`,
    });
  // Headings often carry names (the client, the installation), so only controls are checked.
  if ((role === "button" || role === "tab" || role === "link") && isTitleCase(t))
    out.push({
      rule: "Sentence case",
      severity: "warn",
      message: `Labels are sentence case: “${toSentenceCase(t)}”, not “${t}”.`,
    });
  return out;
}

function words(t: string) {
  return t.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w));
}

/** Every word after the first (longer than 2 letters, not an acronym or a name) is capitalised. */
export function isTitleCase(t: string): boolean {
  const ws = words(t)
    .slice(1)
    .filter((w) => w.length > 2 && !KEEP_CAPS.test(w.replace(/[^\w-]/g, "")));
  return ws.length > 0 && ws.every((w) => /^[A-Z][a-z]/.test(w));
}

export function toSentenceCase(t: string): string {
  let first = true;
  return t.replace(/[A-Za-z][\w'’-]*/g, (w) => {
    if (first) {
      first = false;
      return w;
    }
    return KEEP_CAPS.test(w) ? w : w.toLowerCase();
  });
}
