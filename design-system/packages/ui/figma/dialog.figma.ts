// url=<OSC>?node-id=47-208
// source=design-system/packages/ui/src/containers/Dialog.tsx
// component=Dialog
import figma from "figma";
import { attr, iconName, node, ui } from "./lib";

// Container=Modal | Sheet is chosen by the presenting route (presentationFor), not by a prop.
const icon = iconName("Icon");

export default {
  example: figma.code`<Dialog
  title=${attr(node.getString("Title"))}
  description=${attr(node.getString("Body"))}${icon ? `\n  icon={${icon}}` : ""}
  actions={<>${node.getSlot("Actions")}</>}
>
  ${node.getSlot("Meta")}
</Dialog>`,
  imports: [ui("Dialog", icon)],
  id: "Dialog",
  metadata: { nestable: true },
};
