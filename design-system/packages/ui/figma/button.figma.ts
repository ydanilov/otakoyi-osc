// url=<OSC>?node-id=10-19
// source=design-system/packages/ui/src/chrome/Button.tsx
// component=Button
import figma from "figma";
import { attr, flag, node, ui } from "./lib";

const variant = node.getEnum("Variant", { "Primary": "primary", "Secondary": "secondary", "Ghost": "ghost", "Destructive": "destructive" });
// Pressed is a runtime state: the component draws it itself.
const disabled = node.getEnum("State", { "Default": false, "Pressed": false, "Disabled": true });

export default {
  example: figma.code`<Button label=${attr(node.getString("Label"))} variant="${variant}" onPress={onPress}${flag("disabled", disabled)} />`,
  imports: [ui("Button")],
  id: "Button",
  metadata: { nestable: true },
};
