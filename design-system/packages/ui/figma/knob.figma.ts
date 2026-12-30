// url=<OSC>?node-id=11-112
// source=design-system/packages/ui/src/controls/Knob.tsx
// component=Knob
import { control, node } from "./lib";

// Orientation only moves the label; the code decides it from the space it gets.
const mode = node.getEnum("Mode", { "Absolute": "absolute", "Relative": "relative", "Color": "hue" });
const size = node.getEnum("Size", { "Regular": "regular", "Compact": "compact" });
const disabled = node.getEnum("State", { "Default": false, "Fine": false, "Active": false, "Disabled": true });

export default control({
  component: "Knob",
  schema: "Knob",
  type: "knob",
  label: node.getString("Label"),
  config: [`mode: "${mode}"`, `size: "${size}"`],
  disabled: disabled,
});
