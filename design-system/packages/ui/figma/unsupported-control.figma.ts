// url=<OSC>?node-id=12-151
// source=design-system/packages/ui/src/controls/discrete.tsx
// component=UnsupportedPlaceholder
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<UnsupportedPlaceholder control={{ id: "control", type: "unsupported", originalType: "newType" }} />`,
  imports: [ui("UnsupportedPlaceholder")],
  id: "UnsupportedPlaceholder",
  metadata: { nestable: true },
};
