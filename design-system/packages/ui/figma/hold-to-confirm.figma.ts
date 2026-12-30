// url=<OSC>?node-id=12-59
// source=design-system/packages/ui/src/controls/HoldToConfirm.tsx
// component=HoldToConfirm
import { control, layerTexts, node } from "./lib";

const tone = node.getEnum("Tone", { "Critical": "critical", "Default": "default" });
// While holding and when done the layer says HOLD… / SENT, not the label.
const idle = node.getEnum("State", { "Idle": true, "Holding": false, "Done": false });

export default control({
  component: "HoldToConfirm",
  schema: "HoldToConfirm",
  type: "holdToConfirm",
  label: idle ? (layerTexts()[0] ?? "") : "Action",
  config: [`tone: "${tone}"`],
});
