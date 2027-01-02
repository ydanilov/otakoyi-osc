import type { IncomingMessage, ServerResponse } from "node:http";
import type { Bridge } from "@osc/bridge-core";
import type { CameraState } from "@osc/controls";

/**
 * Camera frames from the controlling device to the installation (camera control, ADR-023).
 *
 * The pult posts JPEG frames (`POST /api/camera`); the installation reads them on this machine:
 *   GET /camera/<pult>/<control>.mjpg   a live stream (multipart JPEG)
 *   GET /camera/<pult>/<control>.jpg    the latest frame
 *
 * Only the newest frame is kept, in memory. Nothing is written to disk, and the frame is dropped
 * as soon as the camera is off.
 */
export const MAX_FRAME_BYTES = 2 * 1024 * 1024;
/** The camera counts as gone when no frame arrives for this long (app closed, control lost). */
export const CAMERA_TIMEOUT_MS = 5000;
const BOUNDARY = "otakoyi-frame";

export const isJpeg = (b: Uint8Array) =>
  b.length > 4 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;

interface Feed {
  frame: Uint8Array | null;
  /** Last frame, or when the camera was switched on. */
  at: number;
  viewers: Set<ServerResponse>;
}

export class CameraHub {
  private feeds = new Map<string, Feed>();
  private offs: (() => void)[] = [];
  private timer: ReturnType<typeof setInterval>;

  constructor(
    private bridge: Bridge,
    private now: () => number = Date.now,
  ) {
    for (const store of bridge.stores.values())
      for (const c of store.controls()) {
        if (c.type !== "camera") continue;
        const key = `${store.pult.id}/${c.id}`;
        this.feeds.set(key, { frame: null, at: this.now(), viewers: new Set() });
        let on = false;
        this.offs.push(
          store.onChange((id) => {
            if (id !== c.id) return;
            const next = (store.get(id) as CameraState).on;
            if (next === on) return;
            on = next;
            const feed = this.feeds.get(key)!;
            feed.at = this.now();
            if (!on) this.clear(feed);
          }),
        );
      }
    this.timer = setInterval(() => this.check(), 1000);
  }

  private stateOf(key: string): CameraState | undefined {
    const [pult = "", id = ""] = key.split("/");
    return this.bridge.stores.get(pult)?.get(id) as CameraState | undefined;
  }

  /** A frame from the controlling device. false: the camera is switched off. */
  push(pult: string, control: string, frame: Uint8Array): boolean {
    const key = `${pult}/${control}`;
    const feed = this.feeds.get(key);
    if (!feed || !this.stateOf(key)?.on) return false;
    feed.frame = frame;
    feed.at = this.now();
    // A viewer that cannot keep up skips frames instead of falling behind.
    for (const v of feed.viewers) if (!v.writableNeedDrain) writePart(v, frame);
    return true;
  }

  /** Switch off cameras whose device went away, so the installation does not wait for frames. */
  check() {
    for (const [key, feed] of this.feeds) {
      if (!this.stateOf(key)?.on || this.now() - feed.at < CAMERA_TIMEOUT_MS) continue;
      const [pult = "", id = ""] = key.split("/");
      this.bridge.applyValue(
        pult,
        id,
        { patch: { on: false } },
        { device: "bridge", role: "studio" },
      );
    }
  }

  private clear(feed: Feed) {
    feed.frame = null;
    for (const v of feed.viewers) v.end();
    feed.viewers.clear();
  }

  /** Answer `/camera/…`. The caller has checked that the request comes from this machine. */
  serve(req: IncomingMessage, res: ServerResponse, pathname: string) {
    const m = /^\/camera\/([a-z0-9_-]+\/[a-z0-9_-]+)\.(mjpg|jpg)$/.exec(pathname);
    const feed = m && this.feeds.get(m[1]!);
    if (!m || !feed) return res.writeHead(404).end();
    const live = { "cache-control": "no-store", pragma: "no-cache" };
    if (m[2] === "jpg") {
      if (!feed.frame) return res.writeHead(404, live).end();
      return res.writeHead(200, { ...live, "content-type": "image/jpeg" }).end(feed.frame);
    }
    if (!this.stateOf(m[1]!)?.on) return res.writeHead(404, live).end();
    res.writeHead(200, {
      ...live,
      "content-type": `multipart/x-mixed-replace; boundary=${BOUNDARY}`,
    });
    feed.viewers.add(res);
    req.on("close", () => feed.viewers.delete(res));
    if (feed.frame) writePart(res, feed.frame);
    else res.flushHeaders();
  }

  close() {
    clearInterval(this.timer);
    for (const off of this.offs) off();
    for (const f of this.feeds.values()) this.clear(f);
  }
}

function writePart(res: ServerResponse, frame: Uint8Array) {
  res.write(`--${BOUNDARY}\r\nContent-Type: image/jpeg\r\nContent-Length: ${frame.length}\r\n\r\n`);
  res.write(frame);
  res.write("\r\n");
}
