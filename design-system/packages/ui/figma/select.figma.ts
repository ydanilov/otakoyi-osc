// url=<OSC>?node-id=88-626
// source=design-system/packages/ui/src/forms/Select.tsx
// component=Select
import figma from "figma";
import { attr, flag, node, ui } from "./lib";

const disabled = node.getEnum("State", { "Default": false, "Open": false, "Disabled": true });

export default {
  example: figma.code`<Select label=${attr(node.getString("Label"))} value={value} options={options} onChange={setValue}${flag("disabled", disabled)} />`,
  imports: [ui("Select")],
  id: "Select",
  metadata: { nestable: true },
};
