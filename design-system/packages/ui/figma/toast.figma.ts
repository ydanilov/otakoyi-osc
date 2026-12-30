// url=<OSC>?node-id=96-372
// source=design-system/packages/ui/src/chrome/Toast.tsx
// component=Toast
import figma from "figma";
import { attr, iconName, layerTexts, node, ui } from "./lib";

const icon = iconName("Icon");
// The action is the text layer after the message.
const action = node.getBoolean("Show action") ? (layerTexts()[1] ?? "Undo") : undefined;

export default {
  example: figma.code`<Toast message=${attr(node.getString("Text"))}${icon ? ` icon={${icon}}` : ""}${action ? ` actionLabel=${attr(action)} onAction={onAction}` : ""} onDismiss={onDismiss} />`,
  imports: [ui("Toast", icon)],
  id: "Toast",
  metadata: { nestable: true },
};
