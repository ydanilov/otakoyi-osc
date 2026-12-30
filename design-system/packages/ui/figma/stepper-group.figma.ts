// url=<OSC>?node-id=85-2329
// source=design-system/packages/ui/src/patterns/Installation.tsx
// component=StepperGroup
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<StepperGroup items={steppers} values={values} onChange={onStep} />`,
  imports: [ui("StepperGroup")],
  id: "StepperGroup",
  metadata: { nestable: true },
};
