// url=<OSC>?node-id=85-2127
// source=design-system/packages/ui/src/patterns/Installation.tsx
// component=InstallationSwitcher
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<InstallationSwitcher installations={installations} onSelect={onSelect} onAdd={onAdd} />`,
  imports: [ui("InstallationSwitcher")],
  id: "InstallationSwitcher",
  metadata: { nestable: true },
};
