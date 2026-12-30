// url=<OSC>?node-id=10-31
// source=design-system/packages/ui/src/chrome/Status.tsx
// component=ConnectionStatus
import figma from "figma";
import { node, ui } from "./lib";

const state = node.getEnum("State", { "Online": "online", "Connecting": "connecting", "Offline": "offline" });

export default {
  example: figma.code`<ConnectionStatus state="${state}" />`,
  imports: [ui("ConnectionStatus")],
  id: "ConnectionStatus",
  metadata: { nestable: true },
};
