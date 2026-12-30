// url=<OSC>?node-id=47-215
// source=design-system/packages/ui/src/containers/Cards.tsx
// component=ReleaseNote
import figma from "figma";
import { children, flag, node, ui } from "./lib";

export default {
  example: figma.code`<ReleaseNote${flag("latest", node.getBoolean("Latest"))}>${children(node.getString("Text"))}</ReleaseNote>`,
  imports: [ui("ReleaseNote")],
  id: "ReleaseNote",
  metadata: { nestable: true },
};
