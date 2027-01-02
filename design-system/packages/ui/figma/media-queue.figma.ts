// url=<OSC>?node-id=356-985
// source=design-system/packages/ui/src/controls/MediaQueue.tsx
// component=MediaQueue
import { control, layerText } from "./lib";

// The installation reports the queue; the config needs no items.

export default control({
  component: "MediaQueue",
  schema: "MediaQueue",
  type: "mediaQueue",
  label: layerText("Label") ?? "Queue",
});
