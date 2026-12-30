// url=<OSC>?node-id=12-114
// source=design-system/packages/ui/src/controls/discrete.tsx
// component=SceneList
import { control, layerTexts } from "./lib";

const [label = "", ...texts] = layerTexts();
// LIVE is the mark of the active scene, not a scene.
const scenes = texts
  .filter((s) => s !== "LIVE")
  .map((s, i) => `{ id: "scene-${i + 1}", label: ${JSON.stringify(s)}, value: ${i} }`);

export default control({
  component: "SceneList",
  schema: "SceneList",
  type: "sceneList",
  label: label,
  config: [`scenes: [\n      ${scenes.join(",\n      ")},\n    ]`],
});
