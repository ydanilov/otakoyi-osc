// url=<OSC>?node-id=46-209
// source=design-system/packages/ui/src/chrome/Navigation.tsx
// component=NavItem
import figma from "figma";
import { attr, flag, iconName, node, ui } from "./lib";

const icon = iconName("Icon");
const active = node.getEnum("State", { "Default": false, "Active": true });

export default {
  example: figma.code`<NavItem icon={${icon ?? "Icon"}} label=${attr(node.getString("Label"))}${flag("active", active)} onPress={onPress} />`,
  imports: [ui("NavItem", icon)],
  id: "NavItem",
  metadata: { nestable: true },
};
