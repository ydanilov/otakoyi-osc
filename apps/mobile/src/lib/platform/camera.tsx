import type { CameraInput, CameraViewProps } from "@osc/ui";
import { Camera, CameraView } from "expo-camera";
import * as React from "react";
import { Linking } from "react-native";

/**
 * Native (iOS / Android) camera for the camera control: expo-camera (bundled in Expo Go).
 *
 * expo-camera gives no video frames to JS, so frames are stills taken one after another without
 * the shutter sound. That is slower than the web pult's stream; how many a second a phone reaches
 * has to be measured on a device. A real video track needs a native WebRTC module.
 */
function NativeCamera({ facing, torch, fps, onFrame, onReady, onError }: CameraViewProps) {
  const ref = React.useRef<CameraView>(null);
  const [ready, setReady] = React.useState(false);
  const cb = React.useRef({ onFrame, onReady, onError });
  cb.current = { onFrame, onReady, onError };

  React.useEffect(() => {
    if (!ready) return;
    let alive = true;
    let failures = 0;
    const loop = async () => {
      while (alive) {
        const started = Date.now();
        try {
          const shot = await ref.current?.takePictureAsync({
            quality: 0.5,
            skipProcessing: true,
            shutterSound: false,
          });
          if (!alive || !shot) return;
          const body = await (await fetch(shot.uri)).arrayBuffer();
          failures = 0;
          if (alive) cb.current.onFrame(body);
        } catch (e) {
          // Switching cameras interrupts a shot; only a lasting failure is an error.
          failures += 1;
          if (alive && failures > 5) return cb.current.onError(e as Error);
        }
        await new Promise((r) => setTimeout(r, Math.max(30, 1000 / fps - (Date.now() - started))));
      }
    };
    void loop();
    return () => {
      alive = false;
    };
  }, [ready, facing, fps]);

  return (
    <CameraView
      ref={ref}
      style={{ flex: 1 }}
      facing={facing}
      mirror={facing === "front"}
      enableTorch={torch}
      onCameraReady={() => {
        setReady(true);
        cb.current.onReady({ torch: facing === "back" });
      }}
      onMountError={(e) => cb.current.onError(new Error(e.message))}
    />
  );
}

export const cameraInput: CameraInput = {
  available: true,
  async permission() {
    try {
      const p = await Camera.getCameraPermissionsAsync();
      return p.granted ? "granted" : p.canAskAgain ? "undetermined" : "denied";
    } catch {
      return "undetermined";
    }
  },
  async requestPermission() {
    try {
      return (await Camera.requestCameraPermissionsAsync()).granted;
    } catch {
      return false;
    }
  },
  View: NativeCamera,
  openSettings: () => void Linking.openSettings(),
};
