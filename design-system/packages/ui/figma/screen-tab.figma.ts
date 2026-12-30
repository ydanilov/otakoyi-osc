// url=<OSC>?node-id=10-39
// source=design-system/packages/ui/src/chrome/Navigation.tsx
// component=ScreenTab
import figma from "figma";
import { attr, flag, node, ui } from "./lib";

const active = node.getEnum("State", { "Active": true, "Inactive": false });

export default {
  example: figma.code`<ScreenTab label=${attr(node.getString("Label"))}${flag("active", active)} onPress={onPress} />`,
  imports: [ui("ScreenTab")],
  id: "ScreenTab",
  metadata: { nestable: true },
};
