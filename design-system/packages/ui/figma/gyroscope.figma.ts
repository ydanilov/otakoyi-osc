// url=<OSC>?node-id=204-853
// source=design-system/packages/ui/src/controls/Gyroscope.tsx
// component=Gyroscope
import { control, node } from "./lib";

export default control({
  component: "Gyroscope",
  schema: "Gyroscope",
  type: "gyroscope",
  label: node.getString("Label"),
  disabled: node.getEnum("State", { "Off": false, "Live": false, "Permission denied": false, "View only": true }),
});
