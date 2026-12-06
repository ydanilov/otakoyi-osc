import tokens from "@osc/tokens/tokens.json";
import * as React from "react";
import {
  EDGES,
  NODES,
  nodeById,
  storyId,
  type JourneyEdge,
  type JourneyNode,
  type NodeId,
} from "./flow";

/**
 * The Journey map: every screen of the app (live, from its story) and every way between them,
 * drawn from `flow.ts`. Hover a screen to light up where it leads; click it to open its story.
 * Docs pages render with React DOM, so this is plain HTML and SVG in the system's colours.
 */

const ink = tokens.color.dark;
const lime = tokens.brandDefaults.primary;
const font = '"Inter", system-ui, sans-serif';
const mono = '"JetBrains Mono", ui-monospace, monospace';

const COL = 192;
const ROW = 330;
const CARD_W = 156;
const THUMB_W = 124;
const THUMB_H = Math.round((THUMB_W * 852) / 393);
const CARD_H = THUMB_H + 62;
const PAD = 40;
const TOP = 36;

const pos = (n: JourneyNode) => ({ x: PAD + n.at[0] * COL, y: TOP + n.at[1] * ROW });

/** Where a story opens in the Storybook manager (the docs iframe's parent). */
function storyHref(id: string): string {
  try {
    const top = window.top!.location;
    return `${top.origin}${top.pathname}?path=/story/${id}`;
  } catch {
    return `./?path=/story/${id}`;
  }
}

function edgePath(e: JourneyEdge): { d: string; mid: { x: number; y: number } } {
  const a = pos(nodeById(e.from));
  const b = pos(nodeById(e.to));
  const ay = a.y + CARD_H / 2;
  const by = b.y + CARD_H / 2;
  // Same pair both ways: the return path bends the other way.
  const back = b.x < a.x || (b.x === a.x && b.y < a.y);
  const twin = EDGES.filter((x) => x.from === e.from && x.to === e.to).indexOf(e);
  const spread = twin * 16;
  if (a.x === b.x) {
    const x = a.x + (back ? -14 - spread : CARD_W + 14 + spread);
    const sx = back ? a.x : a.x + CARD_W;
    const d = `M ${sx} ${ay} C ${x} ${ay}, ${x} ${by}, ${sx} ${by}`;
    return { d, mid: { x, y: (ay + by) / 2 } };
  }
  if (!back) {
    const sx = a.x + CARD_W;
    const ex = b.x;
    const dy = (by - ay) * 0.1 + spread;
    const d = `M ${sx} ${ay + dy} C ${sx + 60} ${ay + dy}, ${ex - 60} ${by}, ${ex} ${by}`;
    return { d, mid: { x: (sx + ex) / 2, y: (ay + by) / 2 + dy } };
  }
  // Going back: under the cards, so it never crosses a screen.
  const sy = a.y + CARD_H;
  const ey = b.y + CARD_H;
  const low = Math.max(sy, ey) + 34 + spread;
  const sx = a.x + CARD_W / 2 - 20;
  const ex = b.x + CARD_W / 2 + 20;
  const d = `M ${sx} ${sy} C ${sx} ${low}, ${ex} ${low}, ${ex} ${ey}`;
  return { d, mid: { x: (sx + ex) / 2, y: low - 8 } };
}

function Thumb({ node, live }: { node: JourneyNode; live: boolean }) {
  const scale = THUMB_W / 393;
  return (
    <div
      style={{
        width: THUMB_W,
        height: THUMB_H,
        borderRadius: 14,
        overflow: "hidden",
        background: ink.background,
        border: `1px solid ${ink.border}`,
        position: "relative",
        margin: "0 auto",
      }}
    >
      {live ? (
        <iframe
          title={`${node.title} (preview)`}
          src={`iframe.html?id=${storyId(node)}&viewMode=story&globals=frame:none;checks:off&args=still:!true`}
          loading="lazy"
          tabIndex={-1}
          style={{
            width: 393,
            height: 852,
            border: 0,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
            pointerEvents: "none",
          }}
        />
      ) : (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            color: ink.textMuted,
            font: `500 11px ${mono}`,
            padding: 12,
            textAlign: "center",
          }}
        >
          {node.route}
          {node.state ? ` · ${node.state}` : ""}
        </div>
      )}
    </div>
  );
}

export function JourneyMap() {
  const [hover, setHover] = React.useState<NodeId | null>(null);
  const [live, setLive] = React.useState(true);
  const cols = Math.max(...NODES.map((n) => n.at[0])) + 1;
  const rows = Math.max(...NODES.map((n) => n.at[1])) + 1;
  const W = PAD * 2 + (cols - 1) * COL + CARD_W;
  const H = TOP + rows * ROW + 20;
  // A column is named after the screen on the main path (row 1) when there is one.
  const stages = [...Array(cols).keys()].map((col) => {
    const inCol = NODES.filter((n) => n.at[0] === col);
    return [col, (inCol.find((n) => n.at[1] === 1) ?? inCol[0])!.stage] as const;
  });
  const lit = (e: JourneyEdge) => hover !== null && (e.from === hover || e.to === hover);

  return (
    <div style={{ font: `400 13px/18px ${font}`, color: ink.text }}>
      <div style={{ display: "flex", gap: 16, alignItems: "center", margin: "8px 0 12px" }}>
        <label style={{ display: "flex", gap: 8, alignItems: "center", cursor: "pointer" }}>
          <input type="checkbox" checked={live} onChange={(e) => setLive(e.target.checked)} />
          Live screens
        </label>
        <span style={{ color: ink.textMuted }}>
          {NODES.length} screens · {EDGES.length} transitions · hover a screen to trace it, click to
          open it
        </span>
      </div>
      <div
        style={{
          overflowX: "auto",
          background: ink.surface,
          border: `1px solid ${ink.border}`,
          borderRadius: 16,
        }}
      >
        <div style={{ position: "relative", width: W, height: H }}>
          {stages.map(([col, stage], i) =>
            stages.findIndex(([, s]) => s === stage) === i ? (
              <div
                key={col}
                style={{
                  position: "absolute",
                  left: PAD + col * COL,
                  top: 10,
                  font: `600 11px ${mono}`,
                  letterSpacing: 1,
                  textTransform: "uppercase",
                  color: ink.textMuted,
                }}
              >
                {stage}
              </div>
            ) : null,
          )}
          <svg width={W} height={H} style={{ position: "absolute", inset: 0 }} aria-hidden>
            <defs>
              {[
                ["dim", ink.textMuted],
                ["lit", lime],
              ].map(([id, c]) => (
                <marker
                  key={id}
                  id={`arrow-${id}`}
                  viewBox="0 0 10 10"
                  refX="9"
                  refY="5"
                  markerWidth="7"
                  markerHeight="7"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 0 L 10 5 L 0 10 z" fill={c} />
                </marker>
              ))}
            </defs>
            {EDGES.map((e) => {
              const { d } = edgePath(e);
              const on = lit(e);
              return (
                <path
                  key={`${e.from}-${e.trigger}`}
                  d={d}
                  fill="none"
                  stroke={on ? lime : ink.textMuted}
                  strokeOpacity={hover && !on ? 0.15 : on ? 1 : 0.45}
                  strokeWidth={on ? 2 : 1.25}
                  strokeDasharray={e.event ? "5 4" : undefined}
                  markerEnd={`url(#arrow-${on ? "lit" : "dim"})`}
                />
              );
            })}
          </svg>
          {EDGES.filter(lit).map((e) => {
            const { mid } = edgePath(e);
            return (
              <div
                key={`l-${e.from}-${e.trigger}`}
                style={{
                  position: "absolute",
                  left: mid.x,
                  top: mid.y,
                  transform: "translate(-50%, -50%)",
                  background: ink.background,
                  border: `1px solid ${lime}`,
                  color: ink.text,
                  borderRadius: 999,
                  padding: "2px 8px",
                  font: `500 11px ${font}`,
                  whiteSpace: "nowrap",
                  pointerEvents: "none",
                  zIndex: 3,
                }}
              >
                {e.event ? "⚡ " : ""}
                {e.trigger}
              </div>
            );
          })}
          {NODES.map((n) => {
            const p = pos(n);
            const on = hover === n.id;
            return (
              <a
                key={n.id}
                href={storyHref(storyId(n))}
                target="_top"
                onMouseEnter={() => setHover(n.id)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(n.id)}
                onBlur={() => setHover(null)}
                aria-label={`${n.title}: ${n.job} Open its story.`}
                style={{
                  position: "absolute",
                  left: p.x,
                  top: p.y,
                  width: CARD_W,
                  height: CARD_H,
                  boxSizing: "border-box",
                  padding: "12px 10px 10px",
                  borderRadius: 18,
                  background: ink.surfaceRaised,
                  border: `1.5px solid ${on ? lime : ink.border}`,
                  color: ink.text,
                  textDecoration: "none",
                  zIndex: 2,
                  transition: "border-color 120ms",
                }}
              >
                <Thumb node={n} live={live} />
                <div style={{ marginTop: 8, font: `600 13px/16px ${font}` }}>{n.title}</div>
                <div
                  style={{
                    color: ink.textMuted,
                    font: `400 11px/14px ${mono}`,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {n.presentation.phone}
                </div>
              </a>
            );
          })}
        </div>
      </div>
      <p style={{ color: ink.textMuted, margin: "8px 0 0" }}>
        Solid arrow: a tap or gesture. Dashed arrow: a system event (the handshake, a dropped
        connection, a recognised QR).
      </p>
    </div>
  );
}

/** Every transition with the rule behind it. */
export function TransitionsTable() {
  const cell: React.CSSProperties = {
    padding: "8px 10px",
    borderTop: `1px solid ${ink.border}`,
    verticalAlign: "top",
  };
  return (
    <table
      style={{
        width: "100%",
        borderCollapse: "collapse",
        font: `400 13px/18px ${font}`,
        color: ink.text,
      }}
    >
      <thead>
        <tr style={{ textAlign: "left", color: ink.textMuted }}>
          {["From", "Trigger", "To", "Rule"].map((h) => (
            <th key={h} style={{ padding: "6px 10px", fontWeight: 600 }}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {EDGES.map((e) => (
          <tr key={`${e.from}-${e.trigger}`}>
            <td style={cell}>{nodeById(e.from).title}</td>
            <td style={{ ...cell, font: `500 12px/18px ${mono}` }}>
              {e.event ? "⚡ " : ""}
              {e.trigger}
            </td>
            <td style={cell}>{nodeById(e.to).title}</td>
            <td style={{ ...cell, color: ink.textMuted }}>{e.rule ?? ""}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Each screen: what the client does there and how it is presented per device. */
export function ScreensTable() {
  const cell: React.CSSProperties = {
    padding: "8px 10px",
    borderTop: `1px solid ${ink.border}`,
    verticalAlign: "top",
  };
  return (
    <table
      style={{
        width: "100%",
        borderCollapse: "collapse",
        font: `400 13px/18px ${font}`,
        color: ink.text,
      }}
    >
      <thead>
        <tr style={{ textAlign: "left", color: ink.textMuted }}>
          {["Screen", "The client…", "iPhone", "iPad", "Route"].map((h) => (
            <th key={h} style={{ padding: "6px 10px", fontWeight: 600 }}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {NODES.map((n) => (
          <tr key={n.id}>
            <td style={cell}>
              <a href={storyHref(storyId(n))} target="_top" style={{ color: lime }}>
                {n.title}
              </a>
            </td>
            <td style={cell}>{n.job.replace(/^\w/, (c) => c.toLowerCase())}</td>
            <td style={{ ...cell, color: ink.textMuted }}>{n.presentation.phone}</td>
            <td style={{ ...cell, color: ink.textMuted }}>{n.presentation.tablet}</td>
            <td style={{ ...cell, font: `400 12px/18px ${mono}`, color: ink.textMuted }}>
              {n.route}
              {n.state ? ` · ${n.state}` : ""}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
