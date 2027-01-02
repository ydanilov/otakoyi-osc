// url=<OSC>?node-id=355-934
// source=design-system/packages/ui/src/controls/AudioGain.tsx
// component=AudioGain
import { control, layerText } from "./lib";

export default control({
  component: "AudioGain",
  schema: "AudioGain",
  type: "audioGain",
  label: layerText("Label") ?? "Audio in",
  config: ['min: -24', 'max: 24'],
});
