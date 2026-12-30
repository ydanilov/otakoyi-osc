// url=<OSC>?node-id=46-140
// source=design-system/packages/ui/src/chrome/Brand.tsx
// component=Wordmark
import figma from "figma";
import { node, ui } from "./lib";

const size = node.getEnum("Size", { "SM": "sm", "LG": "lg" });

export default {
  example: figma.code`<Wordmark size="${size}" />`,
  imports: [ui("Wordmark")],
  id: "Wordmark",
  metadata: { nestable: true },
};
