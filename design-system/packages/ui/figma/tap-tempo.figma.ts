// url=<OSC>?node-id=355-910
// source=design-system/packages/ui/src/controls/TapTempo.tsx
// component=TapTempo
import { control, layerText } from "./lib";

export default control({
  component: "TapTempo",
  schema: "TapTempo",
  type: "tapTempo",
  label: layerText("Label") ?? "Tempo",
});
