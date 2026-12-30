// url=<OSC>?node-id=31-250
// source=design-system/packages/ui/src/controls/Thumbstick.tsx
// component=Thumbstick
import { control, layerText, node } from "./lib";

export default control({
  component: "Thumbstick",
  schema: "Thumbstick",
  type: "thumbstick",
  label: layerText("Label") ?? "",
  disabled: node.getEnum("State", { "Idle": false, "Dragging": false, "Pressed": false, "Disabled": true }),
});
