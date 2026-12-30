// url=<OSC>?node-id=118-13444
// source=design-system/packages/ui/src/debug/Debug.tsx
// component=DebugHud
import figma from "figma";
import { ui } from "./lib";

export default {
  example: figma.code`<DebugHud versions={versions} metrics={metrics} log={log} />`,
  imports: [ui("DebugHud")],
  id: "DebugHud",
  metadata: { nestable: true },
};
