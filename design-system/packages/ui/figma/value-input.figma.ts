// url=<OSC>?node-id=88-342
// source=design-system/packages/ui/src/forms/Field.tsx
// component=ValueInput
import figma from "figma";
import { attr, flag, node, ui } from "./lib";

const state = node.getEnum("State", { "Default": "default", "Focus": "focus", "Error": "error", "Disabled": "disabled" });

export default {
  example: figma.code`<ValueInput label=${attr(node.getString("Label"))} value={value} onChange={setValue} unit=${attr(node.getString("Unit"))}${flag("disabled", state === "disabled")}${flag("invalid", state === "error")} />`,
  imports: [ui("ValueInput")],
  id: "ValueInput",
  metadata: { nestable: true },
};
