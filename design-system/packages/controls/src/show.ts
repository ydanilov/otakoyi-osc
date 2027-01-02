/**
 * Show controls: camera, cue list, tap tempo, audio gain, crossfader, media queue, layer mixer and
 * schedule. Each is one control with several addresses under its own (`<address>/<slot>`).
 *
 * Its shared value is the whole state, but an interaction is a **patch** — only what the finger
 * changed. The patch travels to the bridge, which merges it into the state it holds and sends OSC
 * for that part alone. A device with an old copy of the other parts can therefore never write them
 * back over what the installation changed meanwhile.
 */
import { argValue, message, type OscArg, type OscMessage } from "@osc/core";
import { SHOW_ADDRESSES, TIME_OF_DAY, type Control, type ControlOf } from "@osc/schema";

export const SHOW_TYPES = [
  "camera",
  "cueList",
  "tapTempo",
  "audioGain",
  "crossfader",
  "mediaQueue",
  "layerMixer",
  "schedule",
] as const;
export type ShowType = (typeof SHOW_TYPES)[number];
export type ShowControl = Extract<Control, { type: ShowType }>;

export const isShowControl = (c: Control): c is ShowControl =>
  (SHOW_TYPES as readonly string[]).includes(c.type);

export type CameraState = { on: boolean; facing: "back" | "front"; torch: boolean };
/** `cue`: index of the cue on stage, −1 before the first; `next`: what GO fires (length = end). */
export type CueListState = { cue: number; next: number };
/** `beat`: 1…beats from the installation's clock, 0 = no clock yet; `sync`: tempo follows audio. */
export type TapTempoState = { bpm: number; beat: number; sync: boolean };
/** `level`: 0–1 on the meter's dB scale, null until the installation reports it. */
export type AudioGainState = { gain: number; level: number | null };
export type Deck = { label: string; image?: string | undefined };
export type CrossfaderState = { mix: number; a: Deck; b: Deck };
export type QueueItem = {
  id: string;
  title: string;
  seconds: number;
  image?: string | undefined;
};
export type MediaQueueState = {
  items: QueueItem[];
  playing: string | null;
  position: number;
  paused: boolean;
};
export type LayerMixerState = {
  levels: Record<string, number>;
  muted: string[];
  solo: string[];
};
export type ScheduleSlot = { id: string; time: string; label: string; quiet: boolean };
/** `now`: the installation's clock (`HH:MM`), null until it reports one. */
export type ScheduleState = { slots: ScheduleSlot[]; active: string | null; now: string | null };

export interface ShowStates {
  camera: CameraState;
  cueList: CueListState;
  tapTempo: TapTempoState;
  audioGain: AudioGainState;
  crossfader: CrossfaderState;
  mediaQueue: MediaQueueState;
  layerMixer: LayerMixerState;
  schedule: ScheduleState;
}
export type ShowState = ShowStates[ShowType];

export interface ShowPatches {
  camera: { on?: boolean; facing?: "back" | "front"; torch?: boolean };
  /** `go`: fire this cue; `next`: only move the pointer. Indices. */
  cueList: { go: number } | { next: number };
  tapTempo: { bpm: number };
  audioGain: { gain: number };
  crossfader: { mix: number };
  mediaQueue: { paused: boolean } | { order: string[] };
  layerMixer: { layer: string; level?: number; mute?: boolean; solo?: boolean };
  schedule: { jump: string };
}
export type ShowPatch = { patch: ShowPatches[ShowType] };

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const f = (v: number): OscArg => ({ type: "f", value: r6(v) });

export const isShowPatch = (v: unknown): v is ShowPatch =>
  isObj(v) && "patch" in v && isObj(v.patch);

// ---------- state ----------

export function initialShow<T extends ShowType>(control: ControlOf<T>): ShowStates[T] {
  return initialState(control as ShowControl) as ShowStates[T];
}

function initialState(c: ShowControl): ShowState {
  switch (c.type) {
    case "camera":
      return { on: false, facing: c.facing, torch: false };
    case "cueList":
      return { cue: -1, next: 0 };
    case "tapTempo":
      return { bpm: clamp(c.default, c.min, c.max), beat: 0, sync: false };
    case "audioGain":
      return { gain: clamp(c.default, c.min, c.max), level: null };
    case "crossfader":
      return {
        mix: c.default,
        a: { label: c.a.label, image: c.a.preview },
        b: { label: c.b.label, image: c.b.preview },
      };
    case "mediaQueue":
      return {
        items: c.items.map((i) => ({ ...i })),
        playing: c.items[0]?.id ?? null,
        position: 0,
        paused: false,
      };
    case "layerMixer":
      return {
        levels: Object.fromEntries(c.layers.map((l) => [l.id, l.default])),
        muted: [],
        solo: [],
      };
    case "schedule":
      return { slots: c.slots.map((s) => ({ ...s })), active: null, now: null };
  }
}

/** The state a component draws: what the store holds, or the initial state before there is any. */
export function showState<T extends ShowType>(c: ControlOf<T>, v: unknown): ShowStates[T] {
  const initial = initialShow(c);
  return isObj(v) && !isShowPatch(v) ? ({ ...initial, ...v } as ShowStates[T]) : initial;
}

const toggleId = (list: string[], id: string, on: boolean, order: readonly { id: string }[]) =>
  order.map((o) => o.id).filter((x) => (x === id ? on : list.includes(x)));

/** State after an interaction. */
export function mergeShow(c: ShowControl, current: unknown, { patch }: ShowPatch): ShowState {
  switch (c.type) {
    case "camera": {
      const next = { ...showState(c, current), ...(patch as ShowPatches["camera"]) };
      // The torch belongs to the back camera while it is live.
      return { ...next, torch: next.torch && next.on && next.facing === "back" };
    }
    case "cueList": {
      const p = patch as ShowPatches["cueList"];
      const s = showState(c, current);
      return "go" in p
        ? { cue: p.go, next: Math.min(p.go + 1, c.cues.length) }
        : { ...s, next: p.next };
    }
    case "tapTempo":
      return { ...showState(c, current), bpm: (patch as ShowPatches["tapTempo"]).bpm };
    case "audioGain":
      return { ...showState(c, current), gain: (patch as ShowPatches["audioGain"]).gain };
    case "crossfader":
      return { ...showState(c, current), mix: (patch as ShowPatches["crossfader"]).mix };
    case "mediaQueue": {
      const p = patch as ShowPatches["mediaQueue"];
      const s = showState(c, current);
      return "paused" in p
        ? { ...s, paused: p.paused }
        : { ...s, items: orderItems(s.items, p.order) };
    }
    case "layerMixer": {
      const p = patch as ShowPatches["layerMixer"];
      const s = showState(c, current);
      return {
        levels: p.level === undefined ? s.levels : { ...s.levels, [p.layer]: p.level },
        muted: p.mute === undefined ? s.muted : toggleId(s.muted, p.layer, p.mute, c.layers),
        solo: p.solo === undefined ? s.solo : toggleId(s.solo, p.layer, p.solo, c.layers),
      };
    }
    case "schedule":
      return { ...showState(c, current), active: (patch as ShowPatches["schedule"]).jump };
  }
}

/**
 * Items in a new order. Ids the queue no longer has are ignored, and items missing from `order`
 * (added by the installation meanwhile) stay at the end, so a stale order never loses anything.
 */
export function orderItems(items: readonly QueueItem[], order: readonly string[]): QueueItem[] {
  const byId = new Map(items.map((i) => [i.id, i]));
  const listed = [...new Set(order)].flatMap((id) => byId.get(id) ?? []);
  const seen = new Set(listed.map((i) => i.id));
  return [...listed, ...items.filter((i) => !seen.has(i.id))];
}

/** What is sent for a cue: its `value`, or its position from 1. */
export const cueValue = (c: ControlOf<"cueList">, i: number) => c.cues[i]?.value ?? i + 1;

// ---------- OSC out ----------

/** Messages for an interaction. The whole state is never sent: a resync must not re-fire a cue. */
export function showMessages(c: ShowControl, value: unknown, previous?: unknown): OscMessage[] {
  if (!isShowPatch(value)) return [];
  const a = c.address;
  switch (c.type) {
    case "camera": {
      const p = value.patch as ShowPatches["camera"];
      const before = showState(c, previous);
      const after = mergeShow(c, previous, value) as CameraState;
      const out: OscMessage[] = [];
      // Facing first, so the installation knows which camera it is about to receive.
      if (p.facing !== undefined) out.push(message(`${a}/facing`, after.facing));
      if (p.torch !== undefined || before.torch !== after.torch)
        out.push(message(`${a}/torch`, after.torch ? 1 : 0));
      if (p.on !== undefined) out.push(message(`${a}/on`, after.on ? 1 : 0));
      return out;
    }
    case "cueList": {
      const p = value.patch as ShowPatches["cueList"];
      return "go" in p
        ? [message(`${a}/go`, cueValue(c, p.go))]
        : [message(`${a}/next`, cueValue(c, p.next))];
    }
    case "tapTempo":
      return [
        { address: `${a}/bpm`, args: [f((value.patch as ShowPatches["tapTempo"]).bpm)] },
      ];
    case "audioGain":
      return [
        { address: `${a}/gain`, args: [f((value.patch as ShowPatches["audioGain"]).gain)] },
      ];
    case "crossfader":
      return [{ address: a, args: [f((value.patch as ShowPatches["crossfader"]).mix)] }];
    case "mediaQueue": {
      const p = value.patch as ShowPatches["mediaQueue"];
      if ("paused" in p) return [message(`${a}/paused`, p.paused ? 1 : 0)];
      const s = mergeShow(c, previous, value) as MediaQueueState;
      return s.items.length ? [message(`${a}/order`, ...s.items.map((i) => i.id))] : [];
    }
    case "layerMixer": {
      const p = value.patch as ShowPatches["layerMixer"];
      const base = `${a}/${p.layer}`;
      const out: OscMessage[] = [];
      if (p.level !== undefined) out.push({ address: `${base}/level`, args: [f(p.level)] });
      if (p.mute !== undefined) out.push(message(`${base}/mute`, p.mute ? 1 : 0));
      if (p.solo !== undefined) out.push(message(`${base}/solo`, p.solo ? 1 : 0));
      return out;
    }
    case "schedule":
      return [message(`${a}/active`, (value.patch as ShowPatches["schedule"]).jump)];
  }
}

// ---------- OSC in ----------

/** Parts of a show control the installation can report, relative to its feedback base. */
export function showSlots(c: ShowControl): string[] {
  const { sends, reports } = SHOW_ADDRESSES[c.type];
  const all: string[] = [...sends, ...reports];
  return c.type === "layerMixer" ? c.layers.flatMap((l) => all.map((x) => `/${l.id}${x}`)) : all;
}

/** What one slot of a state looks like on the wire, to recognise the echo of our own command. */
export function showSlotArgs(c: ShowControl, state: unknown, slot: string): OscArg[] | undefined {
  const one = (m: OscMessage[]) => m[0]?.args;
  switch (c.type) {
    case "camera": {
      const s = showState(c, state);
      if (slot === "/facing") return message("/", s.facing).args;
      return message("/", (slot === "/on" ? s.on : s.torch) ? 1 : 0).args;
    }
    case "cueList": {
      const s = showState(c, state);
      const i = slot === "/go" ? s.cue : s.next;
      return i >= 0 && i < c.cues.length ? message("/", cueValue(c, i)).args : undefined;
    }
    case "tapTempo":
      return one(showMessages(c, { patch: { bpm: showState(c, state).bpm } }));
    case "audioGain":
      return one(showMessages(c, { patch: { gain: showState(c, state).gain } }));
    case "crossfader":
      return one(showMessages(c, { patch: { mix: showState(c, state).mix } }));
    case "mediaQueue": {
      const s = showState(c, state);
      if (slot === "/paused") return message("/", s.paused ? 1 : 0).args;
      return message("/", ...s.items.map((i) => i.id)).args;
    }
    case "layerMixer": {
      const s = showState(c, state);
      const [, layer = "", part] = slot.split("/");
      if (part === "level") return [f(s.levels[layer] ?? 0)];
      return message("/", (part === "mute" ? s.muted : s.solo).includes(layer) ? 1 : 0).args;
    }
    case "schedule":
      return message("/", showState(c, state).active ?? "").args;
  }
}

const MAX_TEXT = 200;
const MAX_ITEMS = 200;
const str = (v: unknown) => (typeof v === "string" && v ? v.slice(0, MAX_TEXT) : undefined);
const truthy = (v: unknown) => v === true || (typeof v === "number" && v > 0);

/** Split flat OSC arguments into rows of `n` (an incomplete last row is dropped). */
function rows(args: unknown[], n: number): unknown[][] {
  const out: unknown[][] = [];
  for (let i = 0; i + n <= args.length && out.length < MAX_ITEMS; i += n)
    out.push(args.slice(i, i + n));
  return out;
}
/** First occurrence of every id. */
const unique = <T extends { id: string }>(list: T[]) =>
  list.filter((x, i) => list.findIndex((y) => y.id === x.id) === i);

/** State after the installation reported `slot`; undefined when the message makes no sense. */
export function showFeedback(
  c: ShowControl,
  slot: string,
  oscArgs: readonly OscArg[],
  current: unknown,
): ShowState | undefined {
  const args = oscArgs.map(argValue);
  const first = args[0];
  switch (c.type) {
    case "camera": {
      if (slot === "/facing")
        return first === "back" || first === "front"
          ? mergeShow(c, current, { patch: { facing: first } })
          : undefined;
      return mergeShow(c, current, { patch: { [slot.slice(1)]: truthy(first) } });
    }
    case "cueList": {
      const i = c.cues.findIndex((_, k) => cueValue(c, k) === first);
      if (i < 0) return undefined;
      return mergeShow(c, current, { patch: slot === "/go" ? { go: i } : { next: i } });
    }
    case "tapTempo": {
      const s = showState(c, current);
      if (slot === "/sync") return { ...s, sync: truthy(first) };
      if (!isNum(first)) return undefined;
      if (slot === "/bpm") return { ...s, bpm: r6(clamp(first, c.min, c.max)) };
      return { ...s, beat: clamp(Math.round(first), 0, c.beats) };
    }
    case "audioGain": {
      if (!isNum(first)) return undefined;
      const s = showState(c, current);
      return slot === "/gain"
        ? { ...s, gain: r6(clamp(first, c.min, c.max)) }
        : { ...s, level: r6(clamp(first, 0, 1)) };
    }
    case "crossfader": {
      const s = showState(c, current);
      if (slot === "") return isNum(first) ? { ...s, mix: r6(clamp(first, 0, 1)) } : undefined;
      const label = str(first);
      if (!label) return undefined;
      // No image in the message: this deck has none to show, rather than the previous scene's.
      const deck: Deck = { label, image: str(args[1]) };
      return slot === "/a" ? { ...s, a: deck } : { ...s, b: deck };
    }
    case "mediaQueue": {
      const s = showState(c, current);
      switch (slot) {
        case "/items": {
          const items = unique(
            rows(args, 4).flatMap(([id, title, seconds, image]) => {
              const key = str(id);
              if (!key) return [];
              return [
                {
                  id: key,
                  title: str(title) ?? key,
                  seconds: isNum(seconds) ? Math.max(0, seconds) : 0,
                  image: str(image),
                },
              ];
            }),
          );
          const playing = items.some((i) => i.id === s.playing) ? s.playing : null;
          return { ...s, items, playing, position: playing ? s.position : 0 };
        }
        case "/playing": {
          const id = str(first) ?? null;
          return { ...s, playing: id, position: id === s.playing ? s.position : 0 };
        }
        case "/position":
          return isNum(first) ? { ...s, position: Math.max(0, r6(first)) } : undefined;
        case "/paused":
          return { ...s, paused: truthy(first) };
        default:
          return { ...s, items: orderItems(s.items, args.filter((x) => typeof x === "string")) };
      }
    }
    case "layerMixer": {
      const [, layer = "", part] = slot.split("/");
      if (part === "level")
        return isNum(first)
          ? mergeShow(c, current, { patch: { layer, level: r6(clamp(first, 0, 1)) } })
          : undefined;
      return mergeShow(c, current, { patch: { layer, [part!]: truthy(first) } });
    }
    case "schedule": {
      const s = showState(c, current);
      if (slot === "/active") return { ...s, active: str(first) ?? null };
      if (slot === "/now")
        return typeof first === "string" && TIME_OF_DAY.test(first)
          ? { ...s, now: first }
          : undefined;
      return {
        ...s,
        slots: unique(
          rows(args, 4).flatMap(([id, time, label, quiet]) => {
            const key = str(id);
            if (!key || typeof time !== "string" || !TIME_OF_DAY.test(time)) return [];
            return [{ id: key, time, label: str(label) ?? key, quiet: truthy(quiet) }];
          }),
        ),
      };
    }
  }
}

// ---------- validation (bridge) ----------

/** A patch from the network, made safe, or undefined. Devices may never send a whole state. */
export function coerceShow(c: ShowControl, v: unknown): ShowPatch | undefined {
  if (!isShowPatch(v)) return undefined;
  const p = v.patch as Record<string, unknown>;
  const keys = Object.keys(p);
  const only = (...allowed: string[]) =>
    keys.length > 0 && keys.every((k) => allowed.includes(k));
  const index = (x: unknown, max: number): x is number =>
    Number.isInteger(x) && (x as number) >= 0 && (x as number) < max;
  switch (c.type) {
    case "camera": {
      if (!only("on", "facing", "torch")) return undefined;
      if (p.on !== undefined && typeof p.on !== "boolean") return undefined;
      if (p.torch !== undefined && typeof p.torch !== "boolean") return undefined;
      if (p.facing !== undefined && p.facing !== "back" && p.facing !== "front") return undefined;
      return { patch: { ...p } as ShowPatches["camera"] };
    }
    case "cueList":
      if (keys.length !== 1) return undefined;
      if (index(p.go, c.cues.length)) return { patch: { go: p.go } };
      if (index(p.next, c.cues.length)) return { patch: { next: p.next } };
      return undefined;
    case "tapTempo":
      return only("bpm") && isNum(p.bpm)
        ? { patch: { bpm: clamp(p.bpm, c.min, c.max) } }
        : undefined;
    case "audioGain":
      return only("gain") && isNum(p.gain)
        ? { patch: { gain: clamp(p.gain, c.min, c.max) } }
        : undefined;
    case "crossfader":
      return only("mix") && isNum(p.mix) ? { patch: { mix: clamp(p.mix, 0, 1) } } : undefined;
    case "mediaQueue":
      if (only("paused") && typeof p.paused === "boolean") return { patch: { paused: p.paused } };
      return only("order") &&
        Array.isArray(p.order) &&
        p.order.length <= MAX_ITEMS &&
        p.order.every((x) => typeof x === "string" && x.length <= MAX_TEXT)
        ? { patch: { order: p.order as string[] } }
        : undefined;
    case "layerMixer": {
      if (!only("layer", "level", "mute", "solo") || keys.length < 2) return undefined;
      if (!c.layers.some((l) => l.id === p.layer)) return undefined;
      if (p.level !== undefined && !isNum(p.level)) return undefined;
      if (p.mute !== undefined && typeof p.mute !== "boolean") return undefined;
      if (p.solo !== undefined && typeof p.solo !== "boolean") return undefined;
      const out = { ...p } as ShowPatches["layerMixer"];
      if (out.level !== undefined) out.level = clamp(out.level, 0, 1);
      return { patch: out };
    }
    case "schedule":
      return only("jump") && typeof p.jump === "string" && p.jump && p.jump.length <= 64
        ? { patch: { jump: p.jump } }
        : undefined;
  }
}

// ---------- tap tempo ----------

/** Taps needed before the tempo is set, and the pause that starts a new count. */
export const TAPS_TO_SET = 4;
export const TAP_RESET_MS = 2000;
const TAPS_KEPT = 8;

/** Add a tap. A long pause starts over, so the first tap of a new song never skews the tempo. */
export function addTap(taps: readonly number[], at: number): number[] {
  const last = taps.at(-1);
  return last === undefined || at - last > TAP_RESET_MS
    ? [at]
    : [...taps, at].slice(-TAPS_KEPT);
}

/** BPM from the taps (mean interval), or null until there are `TAPS_TO_SET`. */
export function tapBpm(
  taps: readonly number[],
  c: Pick<ControlOf<"tapTempo">, "min" | "max" | "step">,
): number | null {
  if (taps.length < TAPS_TO_SET) return null;
  const mean = (taps.at(-1)! - taps[0]!) / (taps.length - 1);
  return mean > 0 ? nudgeBpm(60000 / mean, 0, c) : null;
}

/** BPM moved by `steps`, on the step grid and in range. */
export function nudgeBpm(
  bpm: number,
  steps: number,
  c: Pick<ControlOf<"tapTempo">, "min" | "max" | "step">,
): number {
  return r6(clamp((Math.round(bpm / c.step) + steps) * c.step, c.min, c.max));
}

// ---------- audio gain ----------

/** Meter position 0–1 → dB on the meter's scale (0 dB at the top, −60 at the bottom). */
export const levelDb = (level: number) => Math.round((clamp(level, 0, 1) - 1) * 60);

/** `+6 dB`, `−6 dB`, `0 dB`. */
export function formatDb(db: number): string {
  const v = Math.round(db * 10) / 10;
  return `${v > 0 ? "+" : v < 0 ? "\u2212" : ""}${Math.abs(v)} dB`;
}

// ---------- media queue ----------

/** `0:42`, `12:05`, `1:02:03`. */
export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const p = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  return h ? `${h}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : `${Math.floor(s / 60)}:${p(s % 60)}`;
}

/** What plays now, what comes after it, and where it is in the queue. */
export function queueView(s: MediaQueueState) {
  const at = s.items.findIndex((i) => i.id === s.playing);
  return {
    now: s.items[at],
    upNext: s.items.slice(at + 1),
    place: s.items.length ? `${at < 0 ? "–" : at + 1} / ${s.items.length}` : "",
  };
}

/** Full queue order after moving one of the up-next items. */
export function moveUpNext(s: MediaQueueState, from: number, to: number): string[] {
  const ids = s.items.map((i) => i.id);
  const base = ids.length - queueView(s).upNext.length;
  const [id] = ids.splice(base + from, 1);
  if (id) ids.splice(base + to, 0, id);
  return ids;
}

// ---------- schedule ----------

const DAY = 24 * 60;
export const minutesOf = (time: string) => {
  const [h = 0, m = 0] = time.split(":").map(Number);
  return h * 60 + m;
};

/** Slots in order of their start. */
export const sortedSlots = (slots: readonly ScheduleSlot[]) =>
  [...slots].sort((a, b) => minutesOf(a.time) - minutesOf(b.time));

/** The slot running at `now`: the last one that started, or yesterday's last before the first. */
export function slotAt(slots: readonly ScheduleSlot[], now: string): ScheduleSlot | undefined {
  const day = sortedSlots(slots);
  return day.filter((s) => minutesOf(s.time) <= minutesOf(now)).at(-1) ?? day.at(-1);
}

/** Blocks of the 24 h timeline, 0–1; the last slot runs past midnight into the morning. */
export function timelineBlocks(
  slots: readonly ScheduleSlot[],
): Array<{ key: string; from: number; to: number; slot: ScheduleSlot }> {
  const day = sortedSlots(slots);
  const last = day.at(-1);
  if (!last) return [];
  const out = day.map((slot, i) => ({
    key: slot.id,
    from: minutesOf(slot.time) / DAY,
    to: (day[i + 1] ? minutesOf(day[i + 1]!.time) : DAY) / DAY,
    slot,
  }));
  const first = minutesOf(day[0]!.time);
  if (first > 0) out.unshift({ key: `${last.id}-early`, from: 0, to: first / DAY, slot: last });
  return out.filter((b) => b.to > b.from);
}

// ---------- camera ----------

/**
 * Sends frames one at a time: a frame that arrives while the last is still on its way is dropped.
 * A slow network then lowers the frame rate instead of building up delay. `onLost` fires once when
 * several sends in a row fail.
 */
export function createFramePump<T>(
  send: (frame: T) => Promise<unknown>,
  opts: { fps: number; onLost?: () => void; now?: () => number },
) {
  const now = opts.now ?? Date.now;
  const interval = 1000 / opts.fps;
  let busy = false;
  let last = -Infinity;
  let failures = 0;
  let stopped = false;
  return {
    /** Offer a frame; returns whether it is being sent. */
    push(frame: T): boolean {
      const t = now();
      // A few ms of slack: timers that run at the same rate would otherwise skip every second one.
      if (stopped || busy || t - last < interval - 4) return false;
      busy = true;
      last = t;
      send(frame).then(
        () => {
          busy = false;
          failures = 0;
        },
        () => {
          busy = false;
          failures += 1;
          if (failures === 5 && !stopped) opts.onLost?.();
        },
      );
      return true;
    },
    stop() {
      stopped = true;
    },
  };
}

export type CameraView = "off" | "live" | "denied" | "unsupported" | "lost" | "viewOnly";

export function cameraView(s: {
  on: boolean;
  denied: boolean;
  available: boolean;
  lost: boolean;
  disabled: boolean;
}): CameraView {
  if (s.disabled) return "viewOnly";
  if (!s.available) return "unsupported";
  if (s.denied) return "denied";
  if (s.lost) return "lost";
  return s.on ? "live" : "off";
}

/** The line under the preview (Figma copy). */
export function cameraMessage(view: CameraView, s: CameraState): string {
  switch (view) {
    case "off":
      return "Turn on to show the camera on the installation.";
    case "denied":
      return "Camera access is off for Otakoyi.";
    case "unsupported":
      return "The camera isn’t available on this device.";
    case "lost":
      return "The installation isn’t receiving the camera. Turn it on again.";
    case "viewOnly":
      return "Only the controlling device sends its camera.";
    case "live":
      if (s.facing === "front") return "The front camera is live. The torch works with the back camera.";
      return s.torch
        ? "The back camera is live with the torch on."
        : "The back camera is live on the installation.";
  }
}
