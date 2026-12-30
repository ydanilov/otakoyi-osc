// url=<OSC>?node-id=46-152
// source=design-system/packages/ui/src/chrome/Status.tsx
// component=InfoCard
import figma from "figma";
import { children, iconName, node, ui } from "./lib";

const icon = iconName("Icon");

export default {
  example: figma.code`<InfoCard${icon ? ` icon={${icon}}` : ""}>${children(node.getString("Text"))}</InfoCard>`,
  imports: [ui("InfoCard", icon)],
  id: "InfoCard",
  metadata: { nestable: true },
};
