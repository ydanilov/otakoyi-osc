// url=<OSC>?node-id=31-69
// source=design-system/packages/ui/src/controls/discrete.tsx
// component=ToggleControl
import { control, node } from "./lib";

// On its own (e.g. a channel strip). Several in a row are one Button Group control.

export default control({
  component: "ToggleControl",
  schema: "Toggle",
  type: "toggle",
  label: node.getString("Label"),
  config: ['style: "led"'],
  disabled: node.getEnum("State", { "Off": false, "On": false, "Disabled": true }),
});
