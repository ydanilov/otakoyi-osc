// url=<OSC>?node-id=77-225
// source=design-system/packages/ui/src/media/Image.tsx
// component=ImageTile
import figma from "figma";
import { flag, node, ui } from "./lib";

const state = node.getEnum("State", { "Default": "default", "Selected": "selected", "Live": "live", "Uploading": "uploading", "Failed": "failed", "Add": "add" });
const source = state === "add" ? "" : " source={source}";

export default {
  example: figma.code`<ImageTile state="${state}"${source}${flag("progress={progress}", state === "uploading")} onPress={onPress} />`,
  imports: [ui("ImageTile")],
  id: "ImageTile",
  metadata: { nestable: true },
};
