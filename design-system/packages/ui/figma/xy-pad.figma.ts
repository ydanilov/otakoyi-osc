// url=<OSC>?node-id=11-147
// source=design-system/packages/ui/src/controls/XYPad.tsx
// component=XYPad
import { control, layerText, node } from "./lib";

export default control({
  component: "XYPad",
  schema: "XYPad",
  type: "xy",
  label: layerText("Label") ?? "",
  disabled: node.getEnum("State", { "Default": false, "Dragging": false, "Disabled": true }),
});
