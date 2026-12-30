// url=<OSC>?node-id=128-486
// source=design-system/packages/ui/src/debug/OscLog.tsx
// component=OscLog
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<OscLog lines={lines} />`,
  imports: [ui("OscLog")],
  id: "OscLog",
  metadata: { nestable: true },
};
