// url=<OSC>?node-id=215-862
// source=design-system/packages/ui/src/controls/Camera.tsx
// component=Camera
import { control, node } from "./lib";

export default control({
  component: "Camera",
  schema: "Camera",
  type: "camera",
  label: node.getString("Label"),
  disabled: node.getEnum("State", { "Off": false, "Permission denied": false, "View only": true, "Back": false, "Back · Torch": false, "Front": false }),
});
