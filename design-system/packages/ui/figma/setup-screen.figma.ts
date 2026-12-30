// url=<OSC>?node-id=367-2675
// source=design-system/packages/ui/src/patterns/Setup.tsx
// component=SetupScreen
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<SetupScreen pages={setupPages} />`,
  imports: [ui("SetupScreen")],
  id: "SetupScreen",
  metadata: { nestable: true },
};
