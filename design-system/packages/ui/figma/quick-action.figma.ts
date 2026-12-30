// url=<OSC>?node-id=85-371
// source=design-system/packages/ui/src/media/QuickAction.tsx
// component=QuickAction
import figma from "figma";
import { attr, flag, iconName, node, ui } from "./lib";

const icon = iconName("Icon");
const state = node.getEnum("State", { "Default": "default", "Pressed": "default", "Hold": "hold", "Hold — holding": "hold", "Disabled": "disabled" });

export default {
  example: figma.code`<QuickAction icon={${icon ?? "Icon"}} label=${attr(node.getString("Caption"))}${flag("holdMs={1500}", state === "hold")} onAction={onAction}${flag("disabled", state === "disabled")} />`,
  imports: [ui("QuickAction", icon)],
  id: "QuickAction",
  metadata: { nestable: true },
};
