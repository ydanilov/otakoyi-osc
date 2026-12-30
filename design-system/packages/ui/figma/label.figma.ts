// url=<OSC>?node-id=12-140
// source=design-system/packages/ui/src/controls/discrete.tsx
// component=LabelControl
import { control, layerText, node } from "./lib";

const size = node.getEnum("Size", { "MD": "md", "LG": "lg" });

export default control({
  component: "LabelControl",
  schema: "Label",
  type: "label",
  label: layerText("Label") ?? "",
  addressKey: "feedback",
  config: [`size: "${size}"`],
});
