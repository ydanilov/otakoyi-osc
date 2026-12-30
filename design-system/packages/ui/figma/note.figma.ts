// url=<OSC>?node-id=46-148
// source=design-system/packages/ui/src/chrome/Status.tsx
// component=Note
import figma from "figma";
import { children, node, ui } from "./lib";

export default {
  example: figma.code`<Note>${children(node.getString("Text"))}</Note>`,
  imports: [ui("Note")],
  id: "Note",
  metadata: { nestable: true },
};
