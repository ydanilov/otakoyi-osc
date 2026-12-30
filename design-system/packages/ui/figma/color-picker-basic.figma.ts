// url=<OSC>?node-id=12-141
// source=design-system/packages/ui/src/controls/ColorPicker.tsx
// component=ColorPicker
import { control, layerText } from "./lib";

export default control({
  component: "ColorPicker",
  schema: "ColorPicker",
  type: "colorPicker",
  label: layerText("Label") ?? "",
});
