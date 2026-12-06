import type { Decorator } from "@storybook/react-native-web-vite";
import { PHONE_BREAKPOINT } from "@osc/ui/pult/layout";
import tokens from "@osc/tokens/tokens.json";
import * as React from "react";
import { SafeAreaFrameContext, SafeAreaInsetsContext } from "react-native-safe-area-context";

/**
 * Device frames (toolbar › Frame). A story renders inside a device at its real size in points,
 * with that device's safe-area insets given to `useSafeAreaInsets()` — so a screen is laid out
 * around the Dynamic Island, the home indicator or the on-screen keyboard exactly as on the
 * device. `free` is a frame you resize by dragging its right edge, with the breakpoint marked.
 *
 * The frame is drawn in plain DOM (it is tooling, not the product), scaled down when the canvas
 * is smaller than the device. Sizes and the checks overlay read layout sizes, not the scaled
 * pixels, so a 44 pt target stays 44 pt at any zoom.
 */

export type FrameId =
  | "auto"
  | "none"
  | "iphone"
  | "iphone-keyboard"
  | "ipad-portrait"
  | "ipad-landscape"
  | "browser"
  | "free";

interface Device {
  name: string;
  width: number;
  height: number;
  insets: { top: number; bottom: number; left: number; right: number };
  /** Screen corner radius. */
  radius: number;
  kind: "phone" | "tablet" | "browser";
  keyboard?: number;
}

const IPHONE = { top: 59, bottom: 34, left: 0, right: 0 };
const IPAD = { top: 24, bottom: 20, left: 0, right: 0 };

/** iPhone 16 Pro and iPad Air 11" in points (the app's target devices). */
export const DEVICES: Record<Exclude<FrameId, "auto" | "none" | "free">, Device> = {
  iphone: {
    name: "iPhone 16 Pro",
    width: 393,
    height: 852,
    insets: IPHONE,
    radius: 55,
    kind: "phone",
  },
  "iphone-keyboard": {
    name: "iPhone 16 Pro · keyboard",
    width: 393,
    height: 852,
    insets: IPHONE,
    radius: 55,
    kind: "phone",
    keyboard: 336,
  },
  "ipad-portrait": {
    name: "iPad Air 11″ · portrait",
    width: 820,
    height: 1180,
    insets: IPAD,
    radius: 18,
    kind: "tablet",
  },
  "ipad-landscape": {
    name: "iPad Air 11″ · landscape",
    width: 1180,
    height: 820,
    insets: IPAD,
    radius: 18,
    kind: "tablet",
  },
  browser: {
    name: "Web pult · browser",
    width: 1280,
    height: 800,
    insets: { top: 0, bottom: 0, left: 0, right: 0 },
    radius: 0,
    kind: "browser",
  },
};

export const FRAME_ITEMS: Array<{ value: FrameId; title: string }> = [
  { value: "auto", title: "Story default" },
  { value: "none", title: "No frame" },
  { value: "iphone", title: "iPhone" },
  { value: "iphone-keyboard", title: "iPhone · keyboard" },
  { value: "ipad-portrait", title: "iPad · portrait" },
  { value: "ipad-landscape", title: "iPad · landscape" },
  { value: "browser", title: "Browser (web pult)" },
  { value: "free", title: "Free width (drag)" },
];

// Tooling chrome in the system's own colours (dark surfaces), so frames sit quietly around the work.
const ink = tokens.color.dark;
const BEZEL = "#050507";
const FREE_KEY = "osc-frame-free-width";

const store = {
  get(): number | null {
    try {
      const v = Number(window.sessionStorage.getItem(FREE_KEY));
      return v > 0 ? v : null;
    } catch {
      return null;
    }
  },
  set(v: number) {
    try {
      window.sessionStorage.setItem(FREE_KEY, String(v));
    } catch {
      /* storage can be unavailable (private mode, sandboxed docs); the width just isn't kept */
    }
  },
};

/** Fits a box into the canvas: scale ≤ 1, never upscaled. */
function useFit(w: number, h: number, pad: number) {
  const [vw, setVw] = React.useState(() => window.innerWidth);
  const [vh, setVh] = React.useState(() => window.innerHeight);
  React.useEffect(() => {
    const on = () => {
      setVw(window.innerWidth);
      setVh(window.innerHeight);
    };
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  return Math.min(1, (vw - pad * 2) / w, (vh - pad * 2) / h);
}

function Screen({
  width,
  height,
  insets,
  children,
}: {
  width: number;
  height: number;
  insets: Device["insets"];
  children: React.ReactNode;
}) {
  const frame = React.useMemo(() => ({ x: 0, y: 0, width, height }), [width, height]);
  return (
    <SafeAreaFrameContext.Provider value={frame}>
      <SafeAreaInsetsContext.Provider value={insets}>
        <div
          data-osc-screen=""
          style={{ position: "relative", width, height, display: "flex", overflow: "hidden" }}
        >
          {/* The story fills the screen like the app's root view. */}
          <div style={{ flex: 1, display: "flex", minWidth: 0 }}>{children}</div>
        </div>
      </SafeAreaInsetsContext.Provider>
    </SafeAreaFrameContext.Provider>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        font: `500 12px/16px "JetBrains Mono", ui-monospace, monospace`,
        color: ink.textMuted,
        textAlign: "center",
        marginTop: 12,
      }}
    >
      {children}
    </div>
  );
}

function StatusBar({ device }: { device: Device }) {
  const phone = device.kind === "phone";
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: device.insets.top,
        display: "flex",
        alignItems: phone ? "center" : "flex-end",
        justifyContent: "space-between",
        padding: phone ? "0 34px" : "0 20px 4px",
        font: `600 ${phone ? 17 : 13}px/1 "Inter", system-ui`,
        color: "white",
        mixBlendMode: "difference",
        pointerEvents: "none",
        zIndex: 5,
      }}
    >
      <span>9:41</span>
      <span style={{ letterSpacing: 2 }}>▮▮▮ ◠ ▭</span>
    </div>
  );
}

function Keyboard({ height }: { height: number }) {
  const rows = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height,
        background: ink.surfaceRaised,
        borderTop: `1px solid ${ink.border}`,
        padding: "10px 4px 0",
        display: "flex",
        flexDirection: "column",
        gap: 11,
        pointerEvents: "none",
        zIndex: 6,
      }}
    >
      {rows.map((r, i) => (
        <div
          key={r}
          style={{ display: "flex", gap: 6, justifyContent: "center", padding: `0 ${i * 18}px` }}
        >
          {r.split("").map((k) => (
            <div
              key={k}
              style={{
                flex: 1,
                maxWidth: 34,
                height: 42,
                borderRadius: 5,
                background: ink.surface,
                color: ink.text,
                font: '400 20px/42px "Inter", system-ui',
                textAlign: "center",
              }}
            >
              {k}
            </div>
          ))}
        </div>
      ))}
      <div style={{ display: "flex", gap: 6, padding: "0 4px" }}>
        <div style={{ width: 88, height: 42, borderRadius: 5, background: ink.surface }} />
        <div style={{ flex: 1, height: 42, borderRadius: 5, background: ink.surface }} />
        <div style={{ width: 88, height: 42, borderRadius: 5, background: ink.surface }} />
      </div>
    </div>
  );
}

function DeviceFrame({ device, children }: { device: Device; children: React.ReactNode }) {
  const bezel = device.kind === "phone" ? 12 : device.kind === "tablet" ? 16 : 0;
  const chrome = device.kind === "browser" ? 40 : 0;
  const outerW = device.width + bezel * 2;
  const outerH = device.height + bezel * 2 + chrome;
  const scale = useFit(outerW, outerH + 40, 24);
  const insets = device.keyboard ? { ...device.insets, bottom: device.keyboard } : device.insets;
  return (
    <div style={{ width: outerW * scale, height: (outerH + 28) * scale, margin: "0 auto" }}>
      <div style={{ width: outerW, transform: `scale(${scale})`, transformOrigin: "top left" }}>
        <div
          style={{
            width: outerW,
            height: outerH,
            padding: bezel,
            paddingTop: bezel + chrome,
            boxSizing: "border-box",
            borderRadius: device.radius ? device.radius + bezel : 10,
            background: device.kind === "browser" ? ink.surfaceRaised : BEZEL,
            boxShadow: `0 0 0 1px ${ink.border}, 0 30px 80px rgba(0,0,0,0.45)`,
            position: "relative",
          }}
        >
          {device.kind === "browser" && <BrowserBar />}
          <div style={{ borderRadius: device.radius, overflow: "hidden", position: "relative" }}>
            <Screen width={device.width} height={device.height} insets={insets}>
              {children}
            </Screen>
            {device.kind !== "browser" && <StatusBar device={device} />}
            {device.kind === "phone" && (
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  top: 11,
                  left: "50%",
                  width: 124,
                  height: 36,
                  marginLeft: -62,
                  borderRadius: 18,
                  background: BEZEL,
                  zIndex: 7,
                  pointerEvents: "none",
                }}
              />
            )}
            {device.keyboard && <Keyboard height={device.keyboard} />}
            {device.kind !== "browser" && !device.keyboard && (
              <div
                aria-hidden
                style={{
                  position: "absolute",
                  bottom: 8,
                  left: "50%",
                  width: device.kind === "phone" ? 140 : 320,
                  height: 5,
                  marginLeft: device.kind === "phone" ? -70 : -160,
                  borderRadius: 3,
                  background: "white",
                  mixBlendMode: "difference",
                  zIndex: 7,
                  pointerEvents: "none",
                }}
              />
            )}
          </div>
        </div>
        <Caption>
          {device.name} · {device.width} × {device.height} pt
          {device.keyboard ? ` · keyboard ${device.keyboard} pt` : ""}
          {scale < 1 ? ` · shown at ${Math.round(scale * 100)} %` : ""}
        </Caption>
      </div>
    </div>
  );
}

function BrowserBar() {
  const dot = (c: string) => (
    <span
      style={{ width: 12, height: 12, borderRadius: 6, background: c, display: "inline-block" }}
    />
  );
  return (
    <div
      aria-hidden
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: 0,
        height: 40,
        display: "flex",
        alignItems: "center",
        gap: 8,
        padding: "0 14px",
      }}
    >
      {dot(tokens.color.status.critical)}
      {dot(tokens.color.status.warning)}
      {dot(tokens.color.status.online)}
      <div
        style={{
          marginLeft: 16,
          flex: 1,
          maxWidth: 520,
          height: 26,
          borderRadius: 7,
          background: ink.surface,
          color: ink.textMuted,
          font: '400 13px/26px "Inter", system-ui',
          padding: "0 12px",
        }}
      >
        aurora-hall.local:8080
      </div>
    </div>
  );
}

const MIN_W = 320;
const MAX_W = 1440;
const FREE_H = 820;

/** A screen you resize by dragging its edge; the phone / tablet breakpoint is marked on the ruler. */
function FreeFrame({ children }: { children: React.ReactNode }) {
  const [width, setWidth] = React.useState(() => store.get() ?? 390);
  const [drag, setDrag] = React.useState<{ x: number; w: number } | null>(null);
  const scale = useFit(width + 40, FREE_H + 80, 24);
  React.useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      const w = Math.round(Math.min(MAX_W, Math.max(MIN_W, drag.w + (e.clientX - drag.x) / scale)));
      setWidth(w);
    };
    const up = () => setDrag(null);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [drag, scale]);
  React.useEffect(() => store.set(width), [width]);
  const phone = width < PHONE_BREAKPOINT;
  const ruler = (w: number) => `${(w / MAX_W) * 100}%`;
  const nudge = (e: React.KeyboardEvent) => {
    const step = e.shiftKey ? 50 : 10;
    if (e.key === "ArrowRight") setWidth((w) => Math.min(MAX_W, w + step));
    if (e.key === "ArrowLeft") setWidth((w) => Math.max(MIN_W, w - step));
  };
  return (
    <div style={{ padding: 24 * scale, width: "100%", boxSizing: "border-box" }}>
      <div style={{ transform: `scale(${scale})`, transformOrigin: "top left" }}>
        <div style={{ position: "relative", height: 28, width: MAX_W * 0.6, marginBottom: 12 }}>
          <div
            style={{
              position: "absolute",
              inset: "12px 0 auto",
              height: 4,
              borderRadius: 2,
              background: ink.surfaceRaised,
            }}
          />
          <div
            style={{
              position: "absolute",
              top: 12,
              left: 0,
              height: 4,
              borderRadius: 2,
              width: ruler(width),
              background: tokens.brandDefaults.primary,
            }}
          />
          {[390, PHONE_BREAKPOINT, 820, 1180].map((m) => (
            <div
              key={m}
              style={{
                position: "absolute",
                left: ruler(m),
                top: 0,
                height: 28,
                borderLeft: `1px ${m === PHONE_BREAKPOINT ? "solid" : "dashed"} ${ink.textMuted}`,
              }}
            >
              <span
                style={{
                  position: "absolute",
                  left: 4,
                  top: -2,
                  font: '500 10px "JetBrains Mono", monospace',
                  color: ink.textMuted,
                  whiteSpace: "nowrap",
                }}
              >
                {m === PHONE_BREAKPOINT ? `${m} breakpoint` : m}
              </span>
            </div>
          ))}
        </div>
        <div style={{ display: "flex", alignItems: "stretch" }}>
          <div
            style={{ boxShadow: `0 0 0 1px ${ink.border}`, borderRadius: 8, overflow: "hidden" }}
          >
            <Screen width={width} height={FREE_H} insets={{ top: 0, bottom: 0, left: 0, right: 0 }}>
              {children}
            </Screen>
          </div>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Frame width"
            aria-valuemin={MIN_W}
            aria-valuemax={MAX_W}
            aria-valuenow={width}
            aria-valuetext={`${width} pt, ${phone ? "phone" : "tablet"} layout`}
            onKeyDown={nudge}
            onPointerDown={(e) => {
              e.preventDefault();
              setDrag({ x: e.clientX, w: width });
            }}
            style={{
              width: 20,
              marginLeft: 4,
              cursor: "ew-resize",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              touchAction: "none",
            }}
          >
            <div
              style={{
                width: 5,
                height: 64,
                borderRadius: 3,
                background: drag ? tokens.brandDefaults.primary : ink.textMuted,
              }}
            />
          </div>
        </div>
        <Caption>
          {width} pt · {phone ? "phone" : "tablet"} layout (breakpoint {PHONE_BREAKPOINT} pt) · drag
          the edge, or focus it and use ← →
        </Caption>
      </div>
    </div>
  );
}

/** Resolves the toolbar value against the story's `parameters.frame` default. */
export function frameOf(global: unknown, param: unknown): Exclude<FrameId, "auto"> {
  const g = (global ?? "auto") as FrameId;
  if (g !== "auto") return g;
  return (param as Exclude<FrameId, "auto">) ?? "none";
}

export const withFrame: Decorator = (Story, ctx) => {
  const frame = frameOf(ctx.globals.frame, ctx.parameters.frame);
  // Docs pages show many stories inline: frames are for the canvas.
  if (frame === "none" || ctx.viewMode === "docs") return <Story />;
  const body = (
    <div style={{ display: "flex", flex: 1, minWidth: 0, minHeight: 0 }}>
      <Story />
    </div>
  );
  return (
    <div
      data-osc-frame={frame}
      style={{
        flex: 1,
        minHeight: "100vh",
        padding: "24px 0",
        boxSizing: "border-box",
        width: "100%",
      }}
    >
      {frame === "free" ? (
        <FreeFrame>{body}</FreeFrame>
      ) : (
        <DeviceFrame device={DEVICES[frame]}>{body}</DeviceFrame>
      )}
    </div>
  );
};
