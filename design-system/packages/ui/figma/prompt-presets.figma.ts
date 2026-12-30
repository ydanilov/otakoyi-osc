// url=<OSC>?node-id=93-6659
// source=design-system/packages/ui/src/controls/Prompt.tsx
// component=PromptControl
import { control } from "./lib";

// The presets are made by the client at runtime and live on the bridge, never in the config.

export default control({
  component: "PromptControl",
  schema: "Prompt",
  type: "prompt",
  label: "Prompt",
  config: ['blend: true'],
});
