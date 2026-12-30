// url=<OSC>?node-id=62-846
// source=design-system/packages/ui/src/patterns/Installation.tsx
// component=InstallationActions
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<InstallationActions onAction={onAction} modeState={modes} onModeChange={onModeChange} />`,
  imports: [ui("InstallationActions")],
  id: "InstallationActions",
  metadata: { nestable: true },
};
