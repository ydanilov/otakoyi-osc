// url=<OSC>?node-id=85-2248
// source=design-system/packages/ui/src/patterns/Installation.tsx
// component=ActivityLog
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<ActivityLog items={activity} range={range} onRangeChange={setRange} />`,
  imports: [ui("ActivityLog")],
  id: "ActivityLog",
  metadata: { nestable: true },
};
