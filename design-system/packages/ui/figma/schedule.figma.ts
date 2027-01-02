// url=<OSC>?node-id=356-1075
// source=design-system/packages/ui/src/controls/Schedule.tsx
// component=Schedule
import { control, layerText } from "./lib";

export default control({
  component: "Schedule",
  schema: "Schedule",
  type: "schedule",
  label: layerText("Label") ?? "Today",
  config: ['slots: [{ id: "day", time: "08:00", label: "Day" }, { id: "night", time: "22:00", label: "Night", quiet: true }]'],
});
