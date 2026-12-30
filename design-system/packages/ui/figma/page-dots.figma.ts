// url=<OSC>?node-id=46-200
// source=design-system/packages/ui/src/chrome/Status.tsx
// component=PageDots
import figma from "figma";
import { node, ui } from "./lib";

const count = node.getEnum("Count", { "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7 });
// Figma counts screens from 1, the code from 0.
const current = node.getEnum("Current", { "1": 1, "2": 2, "3": 3, "4": 4, "5": 5, "6": 6, "7": 7 }) ?? 1;

export default {
  example: figma.code`<PageDots count={${count}} active={${current - 1}} />`,
  imports: [ui("PageDots")],
  id: "PageDots",
  metadata: { nestable: true },
};
