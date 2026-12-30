// url=<OSC>?node-id=46-179
// source=design-system/packages/ui/src/chrome/Loader.tsx
// component=Loader
import figma from "figma";
import { attr, node, ui } from "./lib";

const tone = node.getEnum("Tone", { "Primary": "primary", "Warning": "warning" });

export default {
  example: figma.code`<Loader label=${attr(node.getString("Text"))} tone="${tone}" />`,
  imports: [ui("Loader")],
  id: "Loader",
  metadata: { nestable: true },
};
