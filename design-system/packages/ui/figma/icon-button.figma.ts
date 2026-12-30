// url=<OSC>?node-id=34-91
// source=design-system/packages/ui/src/chrome/Button.tsx
// component=IconButton
import figma from "figma";
import { flag, iconName, node, ui } from "./lib";

const icon = iconName("Icon");
const active = node.getEnum("State", { "Default": false, "Active": true });

export default {
  example: figma.code`<IconButton icon={${icon ?? "Icon"}} label="VoiceOver label"${flag("active", active)} onPress={onPress} />`,
  imports: [ui("IconButton", icon)],
  id: "IconButton",
  metadata: { nestable: true },
};
