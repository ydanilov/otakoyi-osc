// url=<OSC>?node-id=12-82
// source=design-system/packages/ui/src/controls/discrete.tsx
// component=Segmented
import { control, layerTexts, node } from "./lib";

const icons = node.getEnum("Content", { "Text": false, "Icon": true });
const disabled = node.getEnum("State", { "Default": false, "Disabled": true });
const [label = "", ...names] = layerTexts();
const options = icons
  ? ['{ label: "Day", value: 0, icon: "sun" }', '{ label: "Night", value: 1, icon: "moon" }']
  : names.map((name, i) => `{ label: ${JSON.stringify(name)}, value: ${i} }`);

export default control({
  component: "Segmented",
  schema: "Segmented",
  type: "segmented",
  label: label,
  config: [`options: [${options.join(", ")}]`],
  disabled: disabled,
});
