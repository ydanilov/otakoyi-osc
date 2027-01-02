import * as React from "react";
import { Image } from "react-native";
import type { CameraInput, CameraViewProps } from "../platform/services";
import { SAMPLE_TEAL } from "./images";

/** A stand-in camera for stories: a still picture that delivers a tiny frame `fps` times a second. */
function StoryCamera({ facing, fps, onFrame, onReady }: CameraViewProps) {
  const cb = React.useRef({ onFrame, onReady });
  cb.current = { onFrame, onReady };
  React.useEffect(() => cb.current.onReady({ torch: facing === "back" }), [facing]);
  React.useEffect(() => {
    const id = setInterval(() => cb.current.onFrame(new Uint8Array([0xff, 0xd8, 0xff])), 1000 / fps);
    return () => clearInterval(id);
  }, [fps]);
  return (
    <Image
      source={SAMPLE_TEAL}
      resizeMode="cover"
      style={{
        width: "100%",
        height: "100%",
        transform: [{ scaleX: facing === "front" ? -1 : 1 }],
      }}
    />
  );
}

export const storyCamera: CameraInput = {
  available: true,
  permission: async () => "granted",
  requestPermission: async () => true,
  View: StoryCamera,
};
