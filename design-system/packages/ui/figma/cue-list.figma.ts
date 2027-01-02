// url=<OSC>?node-id=355-889
// source=design-system/packages/ui/src/controls/CueList.tsx
// component=CueList
import { control, layerText } from "./lib";

export default control({
  component: "CueList",
  schema: "CueList",
  type: "cueList",
  label: layerText("Label") ?? "Cues",
  config: ['cues: [{ id: "q1", label: "Q1 · Doors" }, { id: "q2", label: "Q2 · Intro" }]'],
});
