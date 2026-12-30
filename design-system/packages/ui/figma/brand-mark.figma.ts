// url=<OSC>?node-id=46-133
// source=design-system/packages/ui/src/chrome/Brand.tsx
// component=BrandMark
import figma from "figma";
import { node, ui } from "./lib";

const size = node.getEnum("Size", { "SM": "sm", "MD": "md", "LG": "lg", "Size4": "md" });

export default {
  example: figma.code`<BrandMark size="${size}" />`,
  imports: [ui("BrandMark")],
  id: "BrandMark",
  metadata: { nestable: true },
};
