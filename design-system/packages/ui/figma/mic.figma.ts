// url=<OSC>?node-id=80-681
// source=design-system/packages/ui/src/controls/media.tsx
// component=MicControl
import { control, node } from "./lib";

export default control({
  component: "MicControl",
  schema: "Mic",
  type: "mic",
  label: node.getString("Label"),
  config: ['outputs: ["level", "bands", "beat"]'],
  disabled: node.getEnum("State", { "Off": false, "Listening": false, "Peak": false, "Permission denied": false, "View only": true }),
});
