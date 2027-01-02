import { Bridge } from "@osc/bridge-core";
import { argValue, type OscMessage } from "@osc/core";
import { parseConfig } from "@osc/schema";
import { afterEach, describe, expect, it, vi } from "vitest";
import demo from "../../../design-system/packages/schema/examples/demo-installation.json";
import { CAMERA_TIMEOUT_MS, CameraHub, isJpeg } from "./camera";

afterEach(() => vi.useRealTimers());

describe("CameraHub", () => {
  it("switches the camera off when its device stops sending", () => {
    vi.useFakeTimers();
    const parsed = parseConfig(demo);
    if (!parsed.ok) throw new Error("config");
    const osc: OscMessage[] = [];
    const bridge = new Bridge(parsed.config, {
      now: Date.now,
      log: () => {},
      sendOsc: (_, m) => osc.push(...m),
    });
    const hub = new CameraHub(bridge);
    const who = { device: "phone", role: "client" as const };
    bridge.applyValue("live", "camera", { patch: { on: true } }, who);
    const frame = new Uint8Array([0xff, 0xd8, 0xff, 0, 0]);
    vi.advanceTimersByTime(CAMERA_TIMEOUT_MS - 1500);
    expect(hub.push("live", "camera", frame)).toBe(true);
    vi.advanceTimersByTime(CAMERA_TIMEOUT_MS - 1500);
    expect(bridge.stores.get("live")!.get("camera")).toMatchObject({ on: true });
    vi.advanceTimersByTime(3000);
    expect(bridge.stores.get("live")!.get("camera")).toMatchObject({ on: false });
    expect(osc.map((m) => [m.address, argValue(m.args[0]!)])).toEqual([
      ["/show/camera/on", 1],
      ["/show/camera/on", 0],
    ]);
    expect(hub.push("live", "camera", frame)).toBe(false);
    hub.close();
  });

  it("knows a JPEG by its bytes", () => {
    expect(isJpeg(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1]))).toBe(true);
    expect(isJpeg(new TextEncoder().encode("GIF89a"))).toBe(false);
  });
});
