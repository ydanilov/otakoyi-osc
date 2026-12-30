// url=<OSC>?node-id=84-934
// source=design-system/packages/ui/src/patterns/Mix.tsx
// component=PromptMix
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<PromptMix options={prompts} a={a} b={b} mix={mix} onA={setA} onB={setB} onMix={setMix} />`,
  imports: [ui("PromptMix")],
  id: "PromptMix",
  metadata: { nestable: true },
};
