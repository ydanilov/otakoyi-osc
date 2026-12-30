// url=<OSC>?node-id=12-40
// source=design-system/packages/ui/src/controls/discrete.tsx
// component=ButtonControl
import { control, layerTexts, node } from "./lib";

const size = node.getEnum("Size", { "Regular": "regular", "Compact": "compact" });
const disabled = node.getEnum("State", { "Idle": false, "Pressed": false, "Disabled": true });

export default control({
  component: "ButtonControl",
  schema: "Button",
  type: "button",
  label: layerTexts()[0] ?? "",
  config: [`size: "${size}"`],
  disabled: disabled,
});
