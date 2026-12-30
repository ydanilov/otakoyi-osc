// url=<OSC>?node-id=46-186
// source=design-system/packages/ui/src/chrome/Status.tsx
// component=Divider
import figma from "figma";
import { attr, layerText, node, ui } from "./lib";

// Inset is drawn by List Card between its rows; on its own it is the plain line.
const labelled = node.getEnum("Type", { "Line": false, "Label": true, "Inset": false });
const label = labelled ? layerText("Text") : undefined;

export default {
  example: figma.code`<Divider${label ? ` label=${attr(label)}` : ""} />`,
  imports: [ui("Divider")],
  id: "Divider",
  metadata: { nestable: true },
};
