// url=<OSC>?node-id=285-1953
// source=design-system/packages/ui/src/patterns/System.tsx
// component=SystemScreen
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<SystemScreen values={system} onChange={onSystemChange} />`,
  imports: [ui("SystemScreen")],
  id: "SystemScreen",
  metadata: { nestable: true },
};
