import type { CameraInput, CameraViewProps } from "@osc/ui";
import * as React from "react";

/**
 * Web pult camera (Metro picks this file for web): getUserMedia drawn to a canvas. The canvas is
 * both the preview and the source of the JPEG frames, so the preview is exactly what is sent.
 * Browsers only allow the camera on secure pages (HTTPS or localhost).
 */
const HEIGHT = { "480p": 480, "720p": 720 } as const;
type TorchCapabilities = MediaTrackCapabilities & { torch?: boolean };

function WebCamera(p: CameraViewProps) {
  const { facing, torch, quality, fps } = p;
  const canvas = React.useRef<HTMLCanvasElement>(null);
  const track = React.useRef<MediaStreamTrack | null>(null);
  const [ready, setReady] = React.useState(false);
  const cb = React.useRef(p);
  cb.current = p;

  React.useEffect(() => {
    const h = HEIGHT[quality];
    const w = Math.round((h * 16) / 9);
    const video = document.createElement("video");
    video.muted = true;
    video.playsInline = true;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setInterval> | undefined;
    let alive = true;
    const open = async () => {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: {
          facingMode: facing === "front" ? "user" : "environment",
          width: { ideal: w },
          height: { ideal: h },
        },
      });
      // Switched off while the browser was still opening the camera.
      if (!alive) return stream.getTracks().forEach((t) => t.stop());
      const t = stream.getVideoTracks()[0]!;
      track.current = t;
      t.onended = () => alive && cb.current.onError(new Error("The camera stopped"));
      video.srcObject = stream;
      await video.play();
      if (!alive) return;
      const caps = (t.getCapabilities?.() ?? {}) as TorchCapabilities;
      cb.current.onReady({ torch: !!caps.torch });
      setReady(true);
      timer = setInterval(() => {
        const c = canvas.current;
        const g = c?.getContext("2d");
        if (!c || !g || !video.videoWidth) return;
        c.width = w;
        c.height = h;
        // Cover the 16:9 frame (a phone held upright gives a tall picture).
        const k = Math.max(w / video.videoWidth, h / video.videoHeight);
        const dw = video.videoWidth * k;
        const dh = video.videoHeight * k;
        if (facing === "front") {
          g.translate(w, 0);
          g.scale(-1, 1);
        }
        g.drawImage(video, (w - dw) / 2, (h - dh) / 2, dw, dh);
        c.toBlob((b) => b && alive && cb.current.onFrame(b), "image/jpeg", 0.7);
      }, 1000 / fps);
    };
    open().catch((e: Error) => alive && cb.current.onError(e));
    return () => {
      alive = false;
      setReady(false);
      clearInterval(timer);
      track.current = null;
      stream?.getTracks().forEach((t) => t.stop());
      video.srcObject = null;
    };
  }, [facing, quality, fps]);

  React.useEffect(() => {
    if (!ready) return;
    const advanced = [{ torch } as MediaTrackConstraintSet];
    track.current?.applyConstraints({ advanced }).catch(() => {});
  }, [torch, ready]);

  return (
    <canvas
      ref={canvas}
      data-testid="camera-canvas"
      style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
    />
  );
}

let refused = false;

export const cameraInput: CameraInput = {
  available: typeof navigator !== "undefined" && !!navigator.mediaDevices?.getUserMedia,
  async permission() {
    try {
      const s = await navigator.permissions.query({ name: "camera" as PermissionName });
      return s.state === "prompt" ? "undetermined" : s.state;
    } catch {
      return refused ? "denied" : "undetermined"; // not every browser can be asked
    }
  },
  async requestPermission() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      s.getTracks().forEach((t) => t.stop());
      refused = false;
      return true;
    } catch {
      refused = true;
      return false;
    }
  },
  View: WebCamera,
};
