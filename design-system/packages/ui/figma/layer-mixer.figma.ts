// url=<OSC>?node-id=356-1016
// source=design-system/packages/ui/src/controls/LayerMixer.tsx
// component=LayerMixer
import { control, layerText } from "./lib";

export default control({
  component: "LayerMixer",
  schema: "LayerMixer",
  type: "layerMixer",
  label: layerText("Label") ?? "Layers",
  config: ['layers: [{ id: "1", label: "L1" }, { id: "2", label: "L2" }, { id: "3", label: "L3" }, { id: "4", label: "L4" }]'],
});
