// url=<OSC>?node-id=46-168
// source=design-system/packages/ui/src/chrome/Status.tsx
// component=Chip
import figma from "figma";
import { attr, node, ui } from "./lib";

const tone = node.getEnum("Tone", { "Primary": "primary", "Warning": "warning", "Critical": "critical", "Muted": "muted" });

export default {
  example: figma.code`<Chip label=${attr(node.getString("Text"))} tone="${tone}" />`,
  imports: [ui("Chip")],
  id: "Chip",
  metadata: { nestable: true },
};
