import { createTheme, themeToHexVars, type BrandInput } from "@osc/tokens";
import tokens from "@osc/tokens/tokens.json";
import {
  blend,
  contrast,
  contrastMinimum,
  copyIssues,
  inPalette,
  parseColor,
  targetSeverity,
  toHex,
  type Category,
  type Rgba,
  type Severity,
} from "./rules";

/**
 * Scans what a story rendered (React Native Web DOM) and returns findings for the overlay:
 * accessibility (axe-core + hit targets + contrast), design-system (colours outside the tokens),
 * content (copy rules, truncated text) and layout (the layout sensor the CI run uses).
 * Skia controls draw into a canvas: their insides are not in the DOM, so only their frame and
 * accessible name are checked here (their contrast is checked by the token contrast tests).
 */

export interface Finding {
  id: string;
  severity: Severity;
  category: Category;
  rule: string;
  message: string;
  el?: Element;
}

export interface CopyEntry {
  text: string;
  role: string;
  chars: number;
  issues: string[];
  el: Element;
}

export interface Report {
  findings: Finding[];
  copy: CopyEntry[];
  ranAt: number;
  axe: "ok" | "skipped" | "failed";
}

const INTERACTIVE =
  'button, a[href], input, select, textarea, [role="button"], [role="link"], [role="switch"], [role="slider"], [role="tab"], [role="checkbox"], [role="radio"], [role="menuitem"], [role="adjustable"]';

/** The scanned area: the device screen when a frame is on, otherwise the story root. */
export function scanRoot(): Element | null {
  return document.querySelector("[data-osc-screen]") ?? document.getElementById("storybook-root");
}

function shown(el: Element): boolean {
  if (!(el instanceof HTMLElement)) return true;
  if (el.closest('[aria-hidden="true"]')) return false;
  const s = getComputedStyle(el);
  if (s.display === "none" || s.visibility === "hidden") return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

/** Visible on screen (not scrolled away inside a pager or a sheet). */
function onScreen(el: Element, root: Element): boolean {
  const r = el.getBoundingClientRect();
  const b = root.getBoundingClientRect();
  return (
    r.right > b.left + 1 && r.left < b.right - 1 && r.bottom > b.top + 1 && r.top < b.bottom - 1
  );
}

/**
 * Not hidden under another layer (a sheet over the pult): what is at the element's centre is the
 * element, inside it, or around it. Content behind a native sheet is not on screen in the app.
 */
function uncovered(el: Element): boolean {
  const r = el.getBoundingClientRect();
  const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
  return !hit || el.contains(hit) || hit.contains(el) || !!hit.closest("[data-osc-checks]");
}

/** Shown, on screen and not covered: what a person can actually see and touch. */
const visibleNow = (el: Element, root: Element) => shown(el) && onScreen(el, root) && uncovered(el);

function accessibleName(el: Element): string {
  const label = el.getAttribute("aria-label");
  if (label?.trim()) return label.trim();
  const by = el.getAttribute("aria-labelledby");
  if (by)
    return by
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? "")
      .join(" ")
      .trim();
  if (el instanceof HTMLInputElement) {
    if (el.labels?.[0]?.textContent) return el.labels[0].textContent.trim();
    if (el.placeholder) return el.placeholder;
  }
  return (el.textContent ?? el.getAttribute("title") ?? "").trim();
}

function roleOf(el: Element): string | null {
  const r = el.getAttribute("role");
  if (r) return r;
  const tag = el.tagName.toLowerCase();
  if (tag === "button") return "button";
  if (tag === "a") return "link";
  if (/^h[1-6]$/.test(tag)) return "heading";
  return null;
}

/** First opaque background behind `el`; `null` when an image, gradient or canvas is in the way. */
function backgroundOf(el: Element): Rgba | null {
  const layers: Rgba[] = [];
  for (let n: Element | null = el; n; n = n.parentElement) {
    const s = getComputedStyle(n);
    if (s.backgroundImage && s.backgroundImage !== "none") return null;
    if (n.querySelector(":scope > canvas, :scope > img")) return null;
    const c = parseColor(s.backgroundColor);
    if (c && c.a > 0) {
      layers.push(c);
      if (c.a >= 1) break;
    }
  }
  const base = layers.pop() ?? { r: 255, g: 255, b: 255, a: 1 };
  return layers.reverse().reduce((acc, l) => blend(l, acc), { ...base, a: 1 });
}

/** Every colour a token can produce for this brand and mode (and the studio look). */
export function paletteFor(brand: BrandInput): Rgba[] {
  const values = new Set<string>();
  for (const b of [brand, { mode: brand.mode }])
    for (const v of Object.values(themeToHexVars(createTheme(b)))) values.add(v);
  const walk = (o: unknown) => {
    if (typeof o === "string") values.add(o);
    else if (o && typeof o === "object") Object.values(o).forEach(walk);
  };
  walk(tokens.color);
  walk(tokens.brandDefaults);
  walk(tokens.control);
  walk(tokens.debug);
  ["#FFFFFF", "#000000"].forEach((v) => values.add(v));
  return [...values].map((v) => parseColor(v)).filter((c): c is Rgba => !!c);
}

let seq = 0;
const finding = (f: Omit<Finding, "id">): Finding => ({ ...f, id: `f${++seq}` });

function scanTargets(root: Element, out: Finding[]) {
  for (const el of Array.from(root.querySelectorAll(INTERACTIVE))) {
    if (!(el instanceof HTMLElement) || !visibleNow(el, root)) continue;
    // A control inside a bigger control (a label inside a row) is hit through its parent.
    if (el.parentElement?.closest(INTERACTIVE)) continue;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const sev = targetSeverity(w, h, tokens.touch.min);
    const name = accessibleName(el);
    if (sev)
      out.push(
        finding({
          severity: sev,
          category: "Accessibility",
          rule: "Hit target",
          message: `“${name || el.getAttribute("role") || el.tagName.toLowerCase()}” is ${w} × ${h} pt; ${
            sev === "error"
              ? "WCAG 2.5.8 asks at least 24 pt"
              : `the minimum is ${tokens.touch.min} pt (or hit slop around it)`
          }.`,
          el,
        }),
      );
    if (!name)
      out.push(
        finding({
          severity: "error",
          category: "Accessibility",
          rule: "Accessible name",
          message: `A ${roleOf(el) ?? "control"} has no name for VoiceOver (give it a label).`,
          el,
        }),
      );
  }
}

function textElements(root: Element): HTMLElement[] {
  const out = new Set<HTMLElement>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode())
    if (n.textContent?.trim() && n.parentElement) out.add(n.parentElement);
  return [...out].filter((el) => visibleNow(el, root));
}

function scanText(root: Element, palette: Rgba[], out: Finding[], copy: CopyEntry[]) {
  for (const el of textElements(root)) {
    const s = getComputedStyle(el);
    const text = Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent)
      .join("")
      .trim();
    if (!text) continue;
    const owner = el.closest(INTERACTIVE);
    const role = owner ? roleOf(owner) : roleOf(el);
    const disabled = !!el.closest('[aria-disabled="true"], :disabled');

    // Contrast (disabled controls are exempt in WCAG).
    const fg = parseColor(s.color);
    const bg = backgroundOf(el);
    if (fg && bg && !disabled && Number(s.opacity) > 0) {
      const ratio = contrast(blend(fg, bg), bg);
      const min = contrastMinimum(parseFloat(s.fontSize), Number(s.fontWeight) || 400);
      if (ratio < min)
        out.push(
          finding({
            severity: "error",
            category: "Accessibility",
            rule: "Contrast",
            message: `“${text.slice(0, 40)}”: ${ratio.toFixed(2)}:1 (${toHex(blend(fg, bg))} on ${toHex(bg)}); needs ${min}:1.`,
            el,
          }),
        );
    }
    if (fg && fg.a > 0 && !inPalette(fg, palette))
      out.push(
        finding({
          severity: "warn",
          category: "Design system",
          rule: "Off-token colour",
          message: `Text colour ${toHex(fg)} is not a token (“${text.slice(0, 30)}”).`,
          el,
        }),
      );

    // Content: truncated text and copy rules.
    const clipped =
      (el.scrollWidth > el.clientWidth + 1 &&
        (s.textOverflow === "ellipsis" || s.overflow === "hidden")) ||
      (s.webkitLineClamp !== "none" &&
        s.webkitLineClamp !== "" &&
        el.scrollHeight > el.clientHeight + 1);
    const issues = copyIssues(text, role);
    if (clipped)
      out.push(
        finding({
          severity: "warn",
          category: "Content",
          rule: "Truncated",
          message: `Cut off with an ellipsis: “${text}” (${text.length} characters). Shorten it or check the component's limit.`,
          el,
        }),
      );
    for (const i of issues) out.push(finding({ ...i, category: "Content", el }));
    copy.push({
      text,
      role: role ?? "text",
      chars: text.length,
      issues: [...issues.map((i) => i.rule), ...(clipped ? ["Truncated"] : [])],
      el,
    });
  }
}

function scanColours(root: Element, palette: Rgba[], out: Finding[]) {
  const seen = new Set<string>();
  for (const el of Array.from(root.querySelectorAll("*"))) {
    if (!(el instanceof HTMLElement) || !visibleNow(el, root)) continue;
    const s = getComputedStyle(el);
    const props: Array<[string, string]> = [["background", s.backgroundColor]];
    if (parseFloat(s.borderTopWidth) > 0) props.push(["border", s.borderTopColor]);
    for (const [what, v] of props) {
      const c = parseColor(v);
      if (!c || c.a === 0 || inPalette(c, palette)) continue;
      const key = `${what}${toHex(c)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(
        finding({
          severity: "warn",
          category: "Design system",
          rule: "Off-token colour",
          message: `${what === "background" ? "Background" : "Border"} ${toHex(c)} is not a token colour.`,
          el,
        }),
      );
    }
  }
}

async function scanAxe(root: Element, out: Finding[]): Promise<Report["axe"]> {
  try {
    const { default: axe } = await import("axe-core");
    const res = await axe.run(root, {
      // Contrast is checked above (axe reads every Skia canvas's pixels for it, which stalls the GPU).
      rules: { "color-contrast": { enabled: false }, region: { enabled: false } },
      resultTypes: ["violations"],
    });
    for (const v of res.violations)
      for (const node of v.nodes.slice(0, 12)) {
        const sel = node.target[0];
        const el = typeof sel === "string" ? (document.querySelector(sel) ?? undefined) : undefined;
        if (el && !visibleNow(el, root)) continue;
        out.push(
          finding({
            severity: v.impact === "critical" || v.impact === "serious" ? "error" : "warn",
            category: "Accessibility",
            rule: v.id,
            message: v.help,
            el,
          }),
        );
      }
    return "ok";
  } catch {
    return "failed";
  }
}

function scanLayout(out: Finding[]) {
  const sensor = (globalThis as { __oscLayout?: () => { checked: number; violations: string[] } })
    .__oscLayout;
  if (!sensor) return;
  for (const v of sensor().violations)
    out.push(finding({ severity: "error", category: "Layout", rule: "Layout sensor", message: v }));
}

export async function runChecks(brand: BrandInput, opts: { axe?: boolean } = {}): Promise<Report> {
  const root = scanRoot();
  const findings: Finding[] = [];
  const copy: CopyEntry[] = [];
  if (!root) return { findings, copy, ranAt: Date.now(), axe: "skipped" };
  const palette = paletteFor(brand);
  scanTargets(root, findings);
  scanText(root, palette, findings, copy);
  scanColours(root, palette, findings);
  scanLayout(findings);
  const axe = opts.axe === false ? "skipped" : await scanAxe(root, findings);
  const order: Record<Severity, number> = { error: 0, warn: 1, info: 2 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);
  return { findings, copy, ranAt: Date.now(), axe };
}
