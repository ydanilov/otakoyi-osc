// url=<OSC>?node-id=85-421
// source=design-system/packages/ui/src/media/ActivityRow.tsx
// component=ActivityRow
import figma from "figma";
import { attr, node, ui } from "./lib";

const kind = node.getEnum("Kind", { "Control": "control", "Restart": "restart", "Error": "error", "Studio": "studio" });

export default {
  example: figma.code`<ActivityRow kind="${kind}" text=${attr(node.getString("Text"))} time=${attr(node.getString("Time"))} />`,
  imports: [ui("ActivityRow")],
  id: "ActivityRow",
  metadata: { nestable: true },
};
