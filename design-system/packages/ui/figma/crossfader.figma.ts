// url=<OSC>?node-id=356-955
// source=design-system/packages/ui/src/controls/Crossfader.tsx
// component=Crossfader
import { control, layerText } from "./lib";

export default control({
  component: "Crossfader",
  schema: "Crossfader",
  type: "crossfader",
  label: layerText("Label") ?? "Mix A / B",
  config: ['a: { label: "Aurora" }', 'b: { label: "Signal" }'],
});
