// url=<OSC>?node-id=12-83
// source=design-system/packages/ui/src/controls/discrete.tsx
// component=ButtonGrid
import { control, layerText } from "./lib";

export default control({
  component: "ButtonGrid",
  schema: "ButtonGrid",
  type: "buttonGrid",
  label: layerText("Label") ?? "",
  config: ['rows: 2', 'cols: 4', 'mode: "momentary"'],
});
