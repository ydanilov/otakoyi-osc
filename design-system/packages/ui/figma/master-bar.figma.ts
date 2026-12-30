// url=<OSC>?node-id=85-396
// source=design-system/packages/ui/src/media/MasterBar.tsx
// component=MasterBar
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<MasterBar value={value} onChange={setValue} muted={muted} onMutedChange={setMuted} />`,
  imports: [ui("MasterBar")],
  id: "MasterBar",
  metadata: { nestable: true },
};
