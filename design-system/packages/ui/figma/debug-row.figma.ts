// url=<OSC>?node-id=128-485
// source=design-system/packages/ui/src/debug/DebugRow.tsx
// component=DebugRow
import figma from "figma";
import { attr, node, ui } from "./lib";

const kind = node.getEnum("Kind", { "Control": "control", "Metric": "metric" });
const address = kind === "control" ? ` address=${attr(node.getString("Address"))}` : "";
const rate = kind === "control" ? ` rate=${attr(node.getString("Rate"))}` : "";

export default {
  example: figma.code`<DebugRow kind="${kind}" label=${attr(node.getString("Label"))}${address} value=${attr(node.getString("Value"))}${rate} />`,
  imports: [ui("DebugRow")],
  id: "DebugRow",
  metadata: { nestable: true },
};
