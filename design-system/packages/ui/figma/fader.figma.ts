// url=<OSC>?node-id=11-79
// source=design-system/packages/ui/src/controls/Fader.tsx
// component=Fader
import { control, node } from "./lib";

const mode = node.getEnum("Mode", { "Absolute": "absolute", "Relative": "relative", "Crossfade": "crossfade" });
const orientation = node.getEnum("Orientation", { "Vertical": "vertical", "Horizontal": "horizontal" });
// Fine, Active and Off are runtime states.
const disabled = node.getEnum("State", { "Default": false, "Fine": false, "Off": false, "Active": false, "Disabled": true });

export default control({
  component: "Fader",
  schema: "Fader",
  type: "fader",
  label: node.getString("Label"),
  config: [`mode: "${mode}"`, `orientation: "${orientation}"`, mode === "crossfade" && 'labels: { a: "A", b: "B" }'],
  disabled: disabled,
});
