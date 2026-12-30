// url=<OSC>?node-id=47-101
// source=design-system/packages/ui/src/containers/Cards.tsx
// component=ListCard
import figma from "figma";
import { node, ui } from "./lib";

export default {
  example: figma.code`<ListCard>${node.getSlot("Rows")}</ListCard>`,
  imports: [ui("ListCard")],
  id: "ListCard",
  metadata: { nestable: true },
};
