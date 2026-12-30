// url=<OSC>?node-id=46-109
// source=design-system/packages/ui/src/chrome/Navigation.tsx
// component=TopBar
import figma from "figma";
import { attr, flag, node, ui } from "./lib";

export default {
  example: figma.code`<TopBar title=${attr(node.getString("Title"))}${flag("onBack={onBack}", node.getBoolean("showBack"))} />`,
  imports: [ui("TopBar")],
  id: "TopBar",
  metadata: { nestable: true },
};
