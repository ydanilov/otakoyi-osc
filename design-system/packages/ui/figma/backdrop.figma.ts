// url=<OSC>?node-id=101-443
// source=design-system/packages/ui/src/connect/Brand.tsx
// component=Backdrop
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<Backdrop source={source}>{content}</Backdrop>`,
  imports: [ui("Backdrop")],
  id: "Backdrop",
  metadata: { nestable: true },
};
