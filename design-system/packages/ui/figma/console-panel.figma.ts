// url=<OSC>?node-id=47-158
// source=design-system/packages/ui/src/containers/Cards.tsx
// component=ConsolePanel
import figma from "figma";
import { attr, node, ui } from "./lib";

const title = node.getBoolean("showTitle") ? node.getString("Title") : undefined;

export default {
  example: figma.code`<ConsolePanel${title ? ` title=${attr(title)}` : ""}>${node.getSlot("Controls")}</ConsolePanel>`,
  imports: [ui("ConsolePanel")],
  id: "ConsolePanel",
  metadata: { nestable: true },
};
