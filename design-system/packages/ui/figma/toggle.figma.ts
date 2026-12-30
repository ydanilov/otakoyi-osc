// url=<OSC>?node-id=12-30
// source=design-system/packages/ui/src/controls/discrete.tsx
// component=ToggleControl
import { control, layerText, node } from "./lib";

const size = node.getEnum("Size", { "Regular": "regular", "Compact": "compact" });
const image = node.getEnum("Content", { "Text": false, "Image": true });
const disabled = node.getEnum("State", { "Off": false, "On": false, "Disabled": true });

export default control({
  component: "ToggleControl",
  schema: "Toggle",
  type: "toggle",
  label: layerText("Logo") ?? "",
  config: ['style: "button"', `size: "${size}"`, image && 'image: "images/pad.jpg" /* asset of the config */'],
  disabled: disabled,
});
