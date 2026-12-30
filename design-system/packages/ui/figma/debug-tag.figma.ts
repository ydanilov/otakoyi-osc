// url=<OSC>?node-id=118-13440
// source=design-system/packages/ui/src/debug/Debug.tsx
// component=DebugTag
import figma from "figma";
import { attr, node, ui } from "./lib";

export default {
  example: figma.code`<DebugTag address=${attr(node.getString("Address"))} value=${attr(node.getString("Value"))} rate=${attr(node.getString("Rate"))} />`,
  imports: [ui("DebugTag")],
  id: "DebugTag",
  metadata: { nestable: true },
};
