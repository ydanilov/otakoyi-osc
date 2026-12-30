// url=<OSC>?node-id=11-172
// source=design-system/packages/ui/src/controls/Meter.tsx
// component=Meter
import { control, layerText } from "./lib";

export default control({
  component: "Meter",
  schema: "Meter",
  type: "meter",
  label: layerText("Label") ?? "",
  addressKey: "feedback",
  config: ['warnAt: 0.8', 'criticalAt: 0.95'],
});
