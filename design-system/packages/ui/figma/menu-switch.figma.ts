// url=<OSC>?node-id=156-14369
// source=design-system/packages/ui/src/forms/MenuSwitch.tsx
// component=MenuSwitch
import figma from "figma";
import { flag, node, ui } from "./lib";

const disabled = node.getEnum("State", { "Off": false, "On": false, "Disabled": true });

export default {
  example: figma.code`<MenuSwitch label="VoiceOver label" value={on} onValueChange={setOn}${flag("disabled", disabled)} />`,
  imports: [ui("MenuSwitch")],
  id: "MenuSwitch",
  metadata: { nestable: true },
};
