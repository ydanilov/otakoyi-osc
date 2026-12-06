import type { Decorator } from "@storybook/react-native-web-vite";
import type { BrandInput } from "@osc/tokens";
import tokens from "@osc/tokens/tokens.json";
import * as React from "react";
import { createPortal } from "react-dom";
import { runChecks, scanRoot, type Finding, type Report } from "./checks";
import type { Category, Severity } from "./rules";

/**
 * Checks overlay (toolbar › Checks). Marks findings right on the rendered screen — a numbered
 * outline per element — with a panel listing them by category and a copy inventory of every
 * string on screen. Re-runs when the story's DOM settles after a change (taps, navigation).
 * `window.__oscChecks()` returns the same report, for scripts.
 */

const ink = tokens.color.dark;
const st = tokens.color.status;
const TONE: Record<Severity, string> = { error: st.critical, warn: st.warning, info: st.studio };
const TABS: Array<Category | "All" | "Copy"> = [
  "All",
  "Accessibility",
  "Design system",
  "Content",
  "Layout",
  "Copy",
];
const font = '"Inter", system-ui, sans-serif';
const mono = '"JetBrains Mono", ui-monospace, monospace';

function useReport(brand: BrandInput) {
  const [report, setReport] = React.useState<Report | null>(null);
  const [running, setRunning] = React.useState(false);
  const brandRef = React.useRef(brand);
  brandRef.current = brand;
  const run = React.useCallback(async () => {
    setRunning(true);
    try {
      setReport(await runChecks(brandRef.current));
    } finally {
      setRunning(false);
    }
  }, []);
  React.useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const schedule = () => {
      clearTimeout(timer);
      timer = setTimeout(() => void run(), 700);
    };
    schedule();
    const root = scanRoot()?.parentElement ?? document.body;
    const obs = new MutationObserver((list) => {
      // Ignore the overlay's own updates.
      if (list.every((m) => (m.target as Element).closest?.("[data-osc-checks]"))) return;
      schedule();
    });
    obs.observe(root, { subtree: true, childList: true, attributes: true, characterData: true });
    return () => {
      obs.disconnect();
      clearTimeout(timer);
    };
  }, [run]);
  React.useEffect(() => {
    (window as { __oscChecks?: () => Promise<Report> }).__oscChecks = () =>
      runChecks(brandRef.current);
  }, []);
  return { report, running, run };
}

/** Re-renders on scroll and resize so the outlines follow their elements. */
function useTick() {
  const [, set] = React.useState(0);
  React.useEffect(() => {
    let raf = 0;
    const on = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => set((n) => n + 1));
    };
    window.addEventListener("scroll", on, true);
    window.addEventListener("resize", on);
    const id = setInterval(on, 500);
    return () => {
      window.removeEventListener("scroll", on, true);
      window.removeEventListener("resize", on);
      clearInterval(id);
    };
  }, []);
}

function Outlines({ findings, focus }: { findings: Finding[]; focus: string | null }) {
  useTick();
  // Outlines stay inside the device screen (like the content they mark).
  const clip = scanRoot()?.getBoundingClientRect();
  return (
    <div
      style={{
        position: "fixed",
        left: clip?.left ?? 0,
        top: clip?.top ?? 0,
        width: clip?.width ?? "100vw",
        height: clip?.height ?? "100vh",
        overflow: "hidden",
        pointerEvents: "none",
        zIndex: 2147483000,
      }}
    >
      {findings.map((f, i) => {
        if (!f.el || !f.el.isConnected) return null;
        const r = f.el.getBoundingClientRect();
        if (!r.width && !r.height) return null;
        const on = focus === f.id;
        const c = TONE[f.severity];
        return (
          <div
            key={f.id}
            style={{
              position: "absolute",
              left: r.left - 2 - (clip?.left ?? 0),
              top: r.top - 2 - (clip?.top ?? 0),
              width: r.width + 4,
              height: r.height + 4,
              border: `${on ? 3 : 1.5}px ${f.severity === "error" ? "solid" : "dashed"} ${c}`,
              borderRadius: 4,
              background: on ? `${c}22` : "transparent",
              pointerEvents: "none",
              zIndex: 2147483000,
            }}
          >
            <span
              style={{
                position: "absolute",
                top: -1,
                left: -1,
                minWidth: 16,
                height: 16,
                padding: "0 3px",
                borderRadius: 8,
                background: c,
                color: ink.background,
                font: `700 10px/16px ${mono}`,
                textAlign: "center",
              }}
            >
              {i + 1}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function Panel({
  report,
  running,
  rerun,
  focus,
  setFocus,
}: {
  report: Report | null;
  running: boolean;
  rerun: () => void;
  focus: string | null;
  setFocus: (id: string | null) => void;
}) {
  const [open, setOpen] = React.useState(true);
  const [tab, setTab] = React.useState<(typeof TABS)[number]>("All");
  const f = report?.findings ?? [];
  const count = (s: Severity) => f.filter((x) => x.severity === s).length;
  const shownFindings = tab === "All" ? f : f.filter((x) => x.category === tab);
  const summary = (
    <span style={{ display: "flex", gap: 10, alignItems: "center" }}>
      <b>Checks</b>
      <span style={{ color: TONE.error }}>● {count("error")}</span>
      <span style={{ color: TONE.warn }}>● {count("warn")}</span>
      {running && <span style={{ color: ink.textMuted }}>running…</span>}
    </span>
  );
  const btn: React.CSSProperties = {
    font: `600 12px ${font}`,
    color: ink.text,
    background: ink.surfaceRaised,
    border: `1px solid ${ink.border}`,
    borderRadius: 8,
    padding: "6px 10px",
    cursor: "pointer",
  };
  return (
    <div
      role="region"
      aria-label="Checks"
      style={{
        position: "fixed",
        right: 12,
        bottom: 12,
        width: open ? 380 : "auto",
        maxHeight: open ? "62vh" : undefined,
        display: "flex",
        flexDirection: "column",
        background: ink.surface,
        color: ink.text,
        border: `1px solid ${ink.border}`,
        borderRadius: 14,
        boxShadow: "0 20px 60px rgba(0,0,0,0.5)",
        font: `400 12px/16px ${font}`,
        zIndex: 2147483001,
        overflow: "hidden",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 12px" }}>
        <div style={{ flex: 1 }}>{summary}</div>
        {open && (
          <button type="button" style={btn} onClick={rerun}>
            Run again
          </button>
        )}
        <button type="button" style={btn} onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {open ? "Hide" : "Show"}
        </button>
      </div>
      {open && (
        <>
          <div
            role="tablist"
            style={{ display: "flex", gap: 4, padding: "0 12px 8px", flexWrap: "wrap" }}
          >
            {TABS.map((t) => {
              const n =
                t === "All"
                  ? f.length
                  : t === "Copy"
                    ? (report?.copy.length ?? 0)
                    : f.filter((x) => x.category === t).length;
              return (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  style={{
                    ...btn,
                    padding: "4px 8px",
                    background: tab === t ? tokens.brandDefaults.primary : "transparent",
                    color: tab === t ? ink.background : ink.text,
                  }}
                >
                  {t} {n}
                </button>
              );
            })}
          </div>
          <div style={{ overflow: "auto", borderTop: `1px solid ${ink.border}` }}>
            {tab === "Copy" ? (
              <CopyTable report={report} setFocus={setFocus} />
            ) : shownFindings.length === 0 ? (
              <p style={{ padding: 16, margin: 0, color: ink.textMuted }}>
                {report ? "Nothing found on this screen." : "Checking…"}
              </p>
            ) : (
              shownFindings.map((x) => (
                <div
                  key={x.id}
                  onMouseEnter={() => setFocus(x.id)}
                  onMouseLeave={() => setFocus(null)}
                  onClick={() => x.el?.scrollIntoView({ block: "center", behavior: "smooth" })}
                  style={{
                    display: "flex",
                    gap: 10,
                    padding: "9px 12px",
                    borderBottom: `1px solid ${ink.border}`,
                    background: focus === x.id ? ink.surfaceRaised : "transparent",
                    cursor: x.el ? "pointer" : "default",
                  }}
                >
                  <span
                    style={{ font: `700 11px/16px ${mono}`, color: TONE[x.severity], minWidth: 22 }}
                  >
                    {f.indexOf(x) + 1}
                  </span>
                  <span style={{ flex: 1 }}>
                    <span style={{ color: ink.textMuted }}>
                      {x.category} · {x.rule}
                    </span>
                    <br />
                    {x.message}
                  </span>
                </div>
              ))
            )}
          </div>
          {report && (
            <div
              style={{
                padding: "8px 12px",
                color: ink.textMuted,
                borderTop: `1px solid ${ink.border}`,
              }}
            >
              axe-core {report.axe} · hit target ≥ {tokens.touch.min} pt · contrast 4.5:1 / 3:1
              large · colours from the tokens
            </div>
          )}
        </>
      )}
    </div>
  );
}

function CopyTable({
  report,
  setFocus,
}: {
  report: Report | null;
  setFocus: (id: string | null) => void;
}) {
  const [hover, setHover] = React.useState<Element | null>(null);
  if (!report) return null;
  return (
    <>
      {hover && <HoverBox el={hover} />}
      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr style={{ color: ink.textMuted, textAlign: "left" }}>
            <th style={{ padding: "6px 12px", fontWeight: 500 }}>Text</th>
            <th style={{ padding: "6px 4px", fontWeight: 500 }}>Role</th>
            <th style={{ padding: "6px 12px", fontWeight: 500, textAlign: "right" }}>Chars</th>
          </tr>
        </thead>
        <tbody>
          {report.copy.map((c, i) => (
            <tr
              key={i}
              onMouseEnter={() => {
                setHover(c.el);
                setFocus(null);
              }}
              onMouseLeave={() => setHover(null)}
              style={{ borderTop: `1px solid ${ink.border}` }}
            >
              <td style={{ padding: "6px 12px" }}>
                {c.text}
                {c.issues.length > 0 && (
                  <span style={{ color: TONE.warn }}> · {c.issues.join(", ")}</span>
                )}
              </td>
              <td style={{ padding: "6px 4px", color: ink.textMuted }}>{c.role}</td>
              <td style={{ padding: "6px 12px", textAlign: "right", font: `400 11px ${mono}` }}>
                {c.chars}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}

function HoverBox({ el }: { el: Element }) {
  const r = el.getBoundingClientRect();
  return (
    <div
      style={{
        position: "fixed",
        left: r.left - 3,
        top: r.top - 3,
        width: r.width + 6,
        height: r.height + 6,
        border: `2px solid ${tokens.brandDefaults.primary}`,
        borderRadius: 4,
        pointerEvents: "none",
        zIndex: 2147483000,
      }}
    />
  );
}

function ChecksOverlay({ brand }: { brand: BrandInput }) {
  const { report, running, run } = useReport(brand);
  const [focus, setFocus] = React.useState<string | null>(null);
  return createPortal(
    <div data-osc-checks="">
      {report && <Outlines findings={report.findings} focus={focus} />}
      <Panel
        report={report}
        running={running}
        rerun={() => void run()}
        focus={focus}
        setFocus={setFocus}
      />
    </div>,
    document.body,
  );
}

/** Needs the brand the story renders with, to know which colours are tokens. */
export const withChecks =
  (brandOf: (ctx: Parameters<Decorator>[1]) => BrandInput): Decorator =>
  (Story, ctx) => {
    const on = ctx.globals.checks === "on" && ctx.viewMode !== "docs";
    const brand = brandOf(ctx);
    return (
      <>
        <Story />
        {on && <ChecksOverlay brand={brand} />}
      </>
    );
  };
