// url=<OSC>?node-id=47-246
// source=design-system/packages/ui/src/containers/Cards.tsx
// component=PultCard
import figma from "figma";
import { attr, flag, iconName, node, ui } from "./lib";

const icon = iconName("Icon");

export default {
  example: figma.code`<PultCard title=${attr(node.getString("Title"))} description=${attr(node.getString("Description"))} icon={${icon ?? "Icon"}}${flag("primary", node.getBoolean("Primary"))} onOpen={onOpen} />`,
  imports: [ui("PultCard", icon)],
  id: "PultCard",
  metadata: { nestable: true },
};
