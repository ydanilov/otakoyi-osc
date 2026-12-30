// url=<OSC>?node-id=139-1797
// source=design-system/packages/ui/src/controls/ColorPicker.tsx
// component=ColorPicker
import { control, layerText, node } from "./lib";

const style = node.getEnum("Style", { "Knobs": "knobs", "Square": "square" });
const sliders = [
  node.getBoolean("showSaturation") && '"saturation"',
  node.getBoolean("showBrightness") && '"brightness"',
].filter(Boolean);

export default control({
  component: "ColorPicker",
  schema: "ColorPicker",
  type: "colorPicker",
  label: layerText("Label") ?? "",
  config: [`pickerStyle: "${style}"`, sliders.length > 0 && `sliders: [${sliders.join(", ")}]`],
});
