// url=<OSC>?node-id=85-2024
// source=design-system/packages/ui/src/patterns/Installation.tsx
// component=QuickActionsRow
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<QuickActionsRow onAction={onAction} />`,
  imports: [ui("QuickActionsRow")],
  id: "QuickActionsRow",
  metadata: { nestable: true },
};
