// url=<OSC>?node-id=46-147
// source=design-system/packages/ui/src/chrome/Status.tsx
// component=StatTile
import figma from "figma";
import { attr, node, ui } from "./lib";

const size = node.getEnum("Size", { "MD": "md", "LG": "lg" });

export default {
  example: figma.code`<StatTile label=${attr(node.getString("Label"))} value=${attr(node.getString("Value"))} size="${size}" />`,
  imports: [ui("StatTile")],
  id: "StatTile",
  metadata: { nestable: true },
};
