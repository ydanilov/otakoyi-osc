// url=<OSC>?node-id=10-32
// source=design-system/packages/ui/src/pult/PultSelect.tsx
// component=PultSelect
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<PultSelect pults={pults} value={pultId} onChange={setPultId} />`,
  imports: [ui("PultSelect")],
  id: "PultSelect",
  metadata: { nestable: true },
};
