// url=<OSC>?node-id=101-446
// source=design-system/packages/ui/src/connect/Brand.tsx
// component=ClientLogo
import figma from "figma";
import { attr, node, ui } from "./lib";

const tagline = node.getBoolean("Show tagline") ? node.getString("Tagline") : undefined;

export default {
  example: figma.code`<ClientLogo name=${attr(node.getString("Logo"))}${tagline ? ` subtitle=${attr(tagline)}` : ""} />`,
  imports: [ui("ClientLogo")],
  id: "ClientLogo",
  metadata: { nestable: true },
};
