// url=<OSC>?node-id=46-187
// source=design-system/packages/ui/src/chrome/Scrim.tsx
// component=Scrim
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<Scrim onPress={onDismiss} />`,
  imports: [ui("Scrim")],
  id: "Scrim",
  metadata: { nestable: true },
};
