// One template for every `Icon/<name>` component; the entries are in icons.figma.batch.json.
import figma from "figma";

const icon = figma.batch.icon;

export default {
  example: figma.code`<Glyph icon={${icon}} />`,
  imports: [`import { Glyph, ${icon} } from "@osc/ui"`],
  id: icon,
  // Parents read the name: components take the icon itself (icon={GearSixIcon}), not an element.
  metadata: { nestable: true, props: { icon } },
};
