// url=<OSC>?node-id=84-1027
// source=design-system/packages/ui/src/patterns/Mix.tsx
// component=Mix
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<Mix options={scenes} a={a} b={b} mix={mix} onA={setA} onB={setB} onMix={setMix} />`,
  imports: [ui("Mix")],
  id: "Mix",
  metadata: { nestable: true },
};
