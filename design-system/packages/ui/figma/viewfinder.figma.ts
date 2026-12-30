// url=<OSC>?node-id=47-267
// source=design-system/packages/ui/src/containers/Viewfinder.tsx
// component=Viewfinder
import figma from "figma";
import { node, ui } from "./lib";

const size = node.getEnum("Size", { "Phone": "phone", "Tablet": "tablet" });

export default {
  example: figma.code`<Viewfinder size="${size}">{camera}</Viewfinder>`,
  imports: [ui("Viewfinder")],
  id: "Viewfinder",
  metadata: { nestable: true },
};
