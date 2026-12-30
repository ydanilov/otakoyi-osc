// url=<OSC>?node-id=10-20
// source=design-system/packages/ui/src/chrome/Status.tsx
// component=Badge
import figma from "figma";
import { attr, node, ui } from "./lib";

export default {
  example: figma.code`<Badge label=${attr(node.getString("Label"))} />`,
  imports: [ui("Badge")],
  id: "Badge",
  metadata: { nestable: true },
};
