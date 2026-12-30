// url=<OSC>?node-id=47-128
// source=design-system/packages/ui/src/containers/Cards.tsx
// component=Section
import figma from "figma";
import { attr, node, ui } from "./lib";

export default {
  example: figma.code`<Section title=${attr(node.getString("Title"))}>${node.getSlot("Content")}</Section>`,
  imports: [ui("Section")],
  id: "Section",
  metadata: { nestable: true },
};
