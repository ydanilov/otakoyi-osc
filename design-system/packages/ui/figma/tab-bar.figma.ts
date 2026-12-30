// url=<OSC>?node-id=47-268
// source=design-system/packages/ui/src/chrome/Navigation.tsx
// component=TabBar
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<TabBar tabs={tabs} value={tab} onChange={setTab} />`,
  imports: [ui("TabBar")],
  id: "TabBar",
  metadata: { nestable: true },
};
