import { message, type OscArg, type OscMessage } from "@osc/core";
import { Control, parseConfig, type ControlOf } from "@osc/schema";
import { describe, expect, it, vi } from "vitest";
import demo from "../../schema/examples/demo-installation.json";
import { coerceValue } from "./coerce";
import { initialValue, messagesFor } from "./logic";
import {
  addTap,
  cameraMessage,
  cameraView,
  createFramePump,
  formatDb,
  formatDuration,
  levelDb,
  mergeShow,
  moveUpNext,
  nudgeBpm,
  orderItems,
  queueView,
  showState,
  slotAt,
  tapBpm,
  timelineBlocks,
  type CueListState,
  type LayerMixerState,
  type MediaQueueState,
} from "./show";
import { PultStore } from "./store";

const parsed = parseConfig(demo);
if (!parsed.ok) throw new Error("demo config invalid");
const cfg = parsed.config;
const pult = cfg.pults.find((p) => p.id === "live")!;
const get = <T extends Control["type"]>(id: string) =>
  pult.pages.flatMap((p) => p.controls).find((c) => c.id === id) as ControlOf<T>;
const wire = (ms: OscMessage[]) =>
  ms.map((m) => [m.address, ...m.args.map((a) => ("value" in a ? a.value : a.type))]);
/** A float as it comes back from the installation (float32). */
const f32 = (v: number): OscArg => ({ type: "f", value: Math.fround(v) });

function setup() {
  let now = 1000;
  const osc: OscMessage[] = [];
  const store = new PultStore(
    cfg,
    pult,
    { send: (_, m) => osc.push(...m) },
    { now: () => now },
  );
  return {
    store,
    sent: () => wire(osc.splice(0)),
    tick: (ms: number) => (now += ms),
    act: (id: string, patch: object) => store.interact(get(id), { patch } as never),
  };
}

describe("show controls: what is sent", () => {
  it("a cue list fires cues by value; Skip only moves the pointer", () => {
    const { store, sent, act } = setup();
    act("cues", { go: 0 });
    expect(sent()).toEqual([["/show/cues/go", 1]]);
    expect(store.get("cues")).toEqual({ cue: 0, next: 1 });
    act("cues", { next: 2 });
    expect(sent()).toEqual([["/show/cues/next", 3]]);
    expect(store.get("cues")).toEqual({ cue: 0, next: 2 });
    act("cues", { go: 3 });
    expect(store.get("cues")).toEqual({ cue: 3, next: 4 }); // end of the stack
  });

  it("the layer mixer sends only the part that changed", () => {
    const { sent, act } = setup();
    act("mixer", { layer: "3", level: 0.25 });
    act("mixer", { layer: "3", mute: true });
    act("mixer", { layer: "2", solo: true });
    expect(sent()).toEqual([
      ["/show/layer/3/level", 0.25],
      ["/show/layer/3/mute", 1],
      ["/show/layer/2/solo", 1],
    ]);
  });

  it("turning to the front camera switches the torch off on the installation too", () => {
    const { store, sent, act } = setup();
    act("camera", { on: true });
    act("camera", { torch: true });
    sent();
    act("camera", { facing: "front" });
    expect(sent()).toEqual([
      ["/show/camera/facing", "front"],
      ["/show/camera/torch", 0],
    ]);
    expect(store.get("camera")).toEqual({ on: true, facing: "front", torch: false });
  });

  it("tempo, gain, mix, pause, order and schedule each have their address", () => {
    const { sent, act } = setup();
    act("tempo", { bpm: 127.9 });
    act("audio-in", { gain: -3.5 });
    act("decks", { mix: 0.62 });
    act("queue", { paused: true });
    act("queue", { order: ["lumen", "break", "keynote", "ledger"] });
    act("today", { jump: "evening" });
    expect(sent()).toEqual([
      ["/show/tempo/bpm", 127.9],
      ["/show/audio/gain", -3.5],
      ["/show/mix", 0.62],
      ["/show/queue/paused", 1],
      ["/show/queue/order", "lumen", "break", "keynote", "ledger"],
      ["/show/schedule/active", "evening"],
    ]);
  });

  it("a whole state is never sent, so a resync cannot fire a cue", () => {
    for (const c of pult.pages.find((p) => p.id === "show")!.controls as Control[])
      expect(messagesFor(c, initialValue(c)), c.id).toEqual([]);
  });
});

describe("show controls: feedback", () => {
  it("moving one layer never rewinds what the installation changed on another", () => {
    const { store, act } = setup();
    store.receive(message("/show/layer/1/mute", 1));
    store.receive({ address: "/show/layer/1/level", args: [f32(0.1)] });
    act("mixer", { layer: "2", level: 0.9 });
    const s = store.get("mixer") as LayerMixerState;
    expect(s.muted).toEqual(["1"]);
    expect(s.levels["1"]).toBeCloseTo(0.1);
    expect(s.levels["2"]).toBe(0.9);
  });

  it("recognises the echo of its own command although another part changed meanwhile", () => {
    const { store, act, tick } = setup();
    act("audio-in", { gain: 3.3 });
    store.receive({ address: "/show/audio/level", args: [f32(0.5)] });
    const changes = vi.fn();
    store.onChange(changes);
    tick(30);
    store.receive({ address: "/show/audio/gain", args: [f32(3.3)] });
    expect(changes).not.toHaveBeenCalled();
    expect(store.get("audio-in")).toMatchObject({ gain: 3.3, level: 0.5 });
  });

  it("the echo of an older drag value does not pull the fader back", () => {
    const { store, act, tick } = setup();
    act("mixer", { layer: "1", level: 0.2 });
    tick(16);
    act("mixer", { layer: "1", level: 0.4 });
    store.receive({ address: "/show/layer/1/level", args: [f32(0.2)] });
    expect((store.get("mixer") as LayerMixerState).levels["1"]).toBe(0.4);
  });

  it("follows cues fired by the installation and ignores unknown ones", () => {
    const { store } = setup();
    store.receive(message("/show/cues/go", 2));
    expect(store.get("cues")).toEqual({ cue: 1, next: 2 });
    store.receive(message("/show/cues/go", 99));
    expect(store.get("cues")).toEqual({ cue: 1, next: 2 });
  });

  it("takes the queue, what plays and the position from the installation", () => {
    const { store } = setup();
    store.receive(
      message("/show/queue/items", "a", "Intro", 20, "", "b", "Loop", 120, "loop.jpg", "a", "x", 1, ""),
    );
    store.receive(message("/show/queue/playing", "b"));
    store.receive(message("/show/queue/position", 42));
    const s = store.get("queue") as MediaQueueState;
    expect(s.items).toEqual([
      { id: "a", title: "Intro", seconds: 20 },
      { id: "b", title: "Loop", seconds: 120, image: "loop.jpg" },
    ]);
    expect(queueView(s)).toMatchObject({ now: { id: "b" }, upNext: [], place: "2 / 2" });
    expect(s.position).toBe(42);
    store.receive(message("/show/queue/playing", "a"));
    expect((store.get("queue") as MediaQueueState).position).toBe(0);
  });

  it("takes decks, tempo clock, schedule and camera state; skips malformed rows", () => {
    const { store } = setup();
    store.receive(message("/show/mix/b", "Waves", "waves.jpg"));
    expect(store.get("decks")).toMatchObject({ b: { label: "Waves", image: "waves.jpg" } });
    store.receive(message("/show/tempo/beat", 3));
    store.receive(message("/show/tempo/sync", 1));
    expect(store.get("tempo")).toMatchObject({ bpm: 128, beat: 3, sync: true });
    store.receive(
      message("/show/schedule/slots", "am", "08:00", "Open", 0, "bad", "25:00", "No", 0),
    );
    store.receive(message("/show/schedule/now", "14:20"));
    store.receive(message("/show/schedule/now", "late"));
    expect(store.get("today")).toEqual({
      slots: [{ id: "am", time: "08:00", label: "Open", quiet: false }],
      active: null,
      now: "14:20",
    });
    store.receive(message("/show/camera/on", 1));
    expect(store.get("camera")).toMatchObject({ on: true });
  });
});

describe("show controls: validation on the bridge", () => {
  const ok = (id: string, patch: object) => coerceValue(get(id), { patch });
  it("accepts patches only, clamped to the control", () => {
    expect(ok("tempo", { bpm: 999 })).toEqual({ patch: { bpm: 240 } });
    expect(ok("audio-in", { gain: -90 })).toEqual({ patch: { gain: -24 } });
    expect(ok("mixer", { layer: "1", level: 7 })).toEqual({ patch: { layer: "1", level: 1 } });
    expect(ok("cues", { go: 3 })).toEqual({ patch: { go: 3 } });
  });
  it("refuses whole states, unknown parts and wrong types", () => {
    for (const c of pult.pages.find((p) => p.id === "show")!.controls as Control[])
      expect(coerceValue(c, initialValue(c)), c.id).toBeUndefined();
    const bad: [string, object][] = [
      ["cues", { go: 4 }],
      ["cues", { go: 1, next: 2 }],
      ["cues", { go: 1.5 }],
      ["tempo", { bpm: "fast" }],
      ["tempo", { bpm: 120, sync: true }],
      ["mixer", { layer: "9", level: 1 }],
      ["mixer", { layer: "1" }],
      ["camera", { facing: "side" }],
      ["camera", {}],
      ["queue", { order: [1] }],
      ["today", { jump: 3 }],
      ["decks", { mix: NaN }],
    ];
    for (const [id, p] of bad) expect(ok(id, p), JSON.stringify(p)).toBeUndefined();
  });
});

describe("tap tempo", () => {
  const c = get<"tapTempo">("tempo");
  it("needs four taps, averages them, and starts over after a pause", () => {
    let taps: number[] = [];
    for (const t of [0, 500, 1000]) taps = addTap(taps, t);
    expect(tapBpm(taps, c)).toBeNull();
    taps = addTap(taps, 1500);
    expect(tapBpm(taps, c)).toBe(120);
    expect(addTap(taps, 9000)).toEqual([9000]);
  });
  it("nudges on a clean 0.1 grid and stays in range", () => {
    expect(nudgeBpm(128, 1, c)).toBe(128.1);
    expect(nudgeBpm(128.1, -1, c)).toBe(128);
    expect(nudgeBpm(240, 1, c)).toBe(240);
  });
});

describe("queue, schedule and levels", () => {
  const state = showState(get<"mediaQueue">("queue"), null);
  it("reorders what is up next and keeps items a stale order does not know", () => {
    expect(moveUpNext(state, 2, 0)).toEqual(["lumen", "break", "keynote", "ledger"]);
    expect(orderItems(state.items, ["break", "gone", "break"]).map((i) => i.id)).toEqual([
      "break",
      "lumen",
      "keynote",
      "ledger",
    ]);
  });
  it("formats durations and decibels", () => {
    expect([42, 90, 3723].map(formatDuration)).toEqual(["0:42", "1:30", "1:02:03"]);
    expect([6, -6, 0, 3.5].map(formatDb)).toEqual(["+6 dB", "−6 dB", "0 dB", "+3.5 dB"]);
    expect([1, 0.9, 0.2].map(levelDb)).toEqual([0, -6, -48]);
  });
  it("the last slot runs past midnight", () => {
    const { slots } = showState(get<"schedule">("today"), null);
    expect(slotAt(slots, "14:20")?.id).toBe("day");
    expect(slotAt(slots, "03:00")?.id).toBe("night");
    const blocks = timelineBlocks(slots);
    expect(blocks.map((b) => b.slot.id)).toEqual(["night", "morning", "day", "evening", "night"]);
    expect(blocks[0]!.from).toBe(0);
    expect(blocks.at(-1)!.to).toBe(1);
    expect(timelineBlocks([])).toEqual([]);
  });
});

describe("camera", () => {
  it("drops frames while one is on its way and reports a lost connection once", async () => {
    let now = 0;
    let settle: (ok: boolean) => void = () => {};
    const onLost = vi.fn();
    const pump = createFramePump<number>(
      () => new Promise((ok, fail) => (settle = (good) => (good ? ok(0) : fail(new Error())))),
      { fps: 10, onLost, now: () => now },
    );
    expect(pump.push(1)).toBe(true);
    now = 500;
    expect(pump.push(2)).toBe(false); // still sending
    settle(true);
    await Promise.resolve();
    await Promise.resolve();
    for (let i = 0; i < 6; i++) {
      now += 100;
      expect(pump.push(i)).toBe(true);
      expect(pump.push(i)).toBe(false);
      settle(false);
      await new Promise((r) => setTimeout(r));
    }
    expect(onLost).toHaveBeenCalledTimes(1);
  });
  it("view only wins, and every view has its line", () => {
    const s = { on: true, denied: true, available: false, lost: true, disabled: true };
    expect(cameraView(s)).toBe("viewOnly");
    expect(cameraView({ ...s, disabled: false })).toBe("unsupported");
    expect(cameraView({ ...s, disabled: false, available: true })).toBe("denied");
    expect(cameraMessage("live", { on: true, facing: "back", torch: true })).toMatch(/torch on/);
  });
});

describe("schema", () => {
  const parse = (x: object) => Control.safeParse({ id: "x", address: "/x", ...x }).success;
  it("checks times, ranges and layer counts", () => {
    expect(parse({ type: "schedule", slots: [{ id: "a", time: "7:00", label: "A" }] })).toBe(false);
    expect(parse({ type: "layerMixer", layers: [{ id: "1", label: "L1" }] })).toBe(false);
    expect(parse({ type: "cueList", cues: [] })).toBe(false);
    expect(parse({ type: "camera", fps: 60 })).toBe(false);
  });
  it("refuses duplicate ids inside a control", () => {
    const bad = structuredClone(demo) as any;
    const page = bad.pults.find((p: any) => p.id === "live").pages.at(-1);
    page.controls[0].cues[1].id = "q1";
    expect(parseConfig(bad).ok).toBe(false);
  });
  it("merging keeps the parts a patch does not name", () => {
    const c = get<"cueList">("cues");
    expect(mergeShow(c, { cue: 1, next: 2 } satisfies CueListState, { patch: { next: 3 } })).toEqual(
      { cue: 1, next: 3 },
    );
  });
});
