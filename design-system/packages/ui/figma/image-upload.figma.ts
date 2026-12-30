// url=<OSC>?node-id=78-307
// source=design-system/packages/ui/src/controls/media.tsx
// component=ImageUpload
import { control, node } from "./lib";

// Every other state follows the upload; the control draws it itself.
const disabled = node.getEnum("State", { "Empty": false, "Selected": false, "Uploading": false, "Processing": false, "Live": false, "Error": false, "Disabled": true });

export default control({
  component: "ImageUpload",
  schema: "ImageUpload",
  type: "image",
  label: node.getString("Label"),
  config: ['aspect: "16:9"', 'maxMB: 10'],
  disabled: disabled,
});
