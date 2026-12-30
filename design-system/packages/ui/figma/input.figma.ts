// url=<OSC>?node-id=32-91
// source=design-system/packages/ui/src/forms/Field.tsx
// component=TextField
import figma from "figma";
import { attr, iconName, node, ui } from "./lib";

const icon = iconName("Icon");
// Focus is a runtime state; the helper text shows only with an error.
const error = node.getEnum("State", { "Default": false, "Focus": false, "Error": true });

export default {
  example: figma.code`<TextField
  label=${attr(node.getString("Label"))}${icon ? `\n  icon={${icon}}` : ""}
  value={value}
  onChangeText={setValue}${error ? `\n  error=${attr(node.getString("Helper"))}` : ""}
/>`,
  imports: [ui("TextField", icon)],
  id: "TextField",
  metadata: { nestable: true },
};
