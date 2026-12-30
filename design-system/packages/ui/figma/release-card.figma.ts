// url=<OSC>?node-id=47-216
// source=design-system/packages/ui/src/containers/Cards.tsx
// component=ReleaseCard
import figma from "figma";
import { attr, flag, node, ui } from "./lib";

export default {
  example: figma.code`<ReleaseCard version=${attr(node.getString("Version"))} date=${attr(node.getString("Date"))}${flag("latest", node.getBoolean("showNew"))}>${node.getSlot("Notes")}</ReleaseCard>`,
  imports: [ui("ReleaseCard")],
  id: "ReleaseCard",
  metadata: { nestable: true },
};
