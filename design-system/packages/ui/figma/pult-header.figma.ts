// url=<OSC>?node-id=10-76
// source=design-system/packages/ui/src/pult/PultHeader.tsx
// component=PultHeader
import figma from "figma";
import { node, ui } from "./lib";

const mode = node.getEnum("Mode", { "Control": "control", "View": "view", "Studio": "studio-has-control" });

export default {
  example: figma.code`<PultHeader
  mode="${mode}"
  connection={connection}
  switcher={<PultSelect pults={pults} value={pultId} onChange={setPultId} />}
  onRequestControl={onRequestControl}
  onOpenSettings={onOpenSettings}
  onOpenInstallation={onOpenInstallation}
/>`,
  imports: [ui("PultHeader", "PultSelect")],
  id: "PultHeader",
  metadata: { nestable: true },
};
