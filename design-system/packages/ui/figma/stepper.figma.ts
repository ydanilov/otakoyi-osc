// url=<OSC>?node-id=85-344
// source=design-system/packages/ui/src/forms/Stepper.tsx
// component=Stepper
import figma from "figma";
import { attr, flag, node, ui } from "./lib";

// Changed is drawn when the value differs from defaultValue.
const disabled = node.getEnum("State", { "Default": false, "Changed": false, "Disabled": true });

export default {
  example: figma.code`<Stepper
  label=${attr(node.getString("Label"))}
  value={value}
  onChange={setValue}
  min={0}
  max={100}
  step={1}
  unit=${attr(node.getString("Unit"))}${flag("disabled", disabled)}
/>`,
  imports: [ui("Stepper")],
  id: "Stepper",
  metadata: { nestable: true },
};
