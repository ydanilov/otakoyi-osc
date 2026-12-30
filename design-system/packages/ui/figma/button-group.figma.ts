// url=<OSC>?node-id=31-70
// source=design-system/packages/ui/src/controls/discrete.tsx
// component=ButtonGroup
import { control, layerText } from "./lib";

export default control({
  component: "ButtonGroup",
  schema: "ButtonGroup",
  type: "buttonGroup",
  label: layerText("Label") ?? "",
  addressKey: null,
  config: [`buttons: [
      { id: "logo", label: "LOGO", caption: "BRAND", address: "/layers/logo" },
      { id: "data", label: "DATA", address: "/layers/data" },
    ]`],
});
