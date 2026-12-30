// url=<OSC>?node-id=32-123
// source=design-system/packages/ui/src/forms/ListRow.tsx
// component=ListRow
import figma from "figma";
import { attr, iconName, node, ui } from "./lib";

const icon = iconName("Icon");
const trailing = node.getEnum("Trailing", { "Chevron": "chevron", "Value": "value", "Switch": "switch", "None": "none", "Destructive": "destructive" });
const rest =
  trailing === "switch"
    ? " checked={on} onCheckedChange={setOn}"
    : trailing === "value" || trailing === "chevron"
      ? ` value=${attr(node.getString("Value"))} onPress={onPress}`
      : " onPress={onPress}";

export default {
  example: figma.code`<ListRow title=${attr(node.getString("Title"))}${icon ? ` icon={${icon}}` : ""} trailing="${trailing}"${rest} />`,
  imports: [ui("ListRow", icon)],
  id: "ListRow",
  metadata: { nestable: true },
};
