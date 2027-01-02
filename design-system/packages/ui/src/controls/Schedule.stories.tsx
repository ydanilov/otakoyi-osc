import type { ControlValue } from "@osc/controls";
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect, userEvent } from "storybook/test";
import { ControlHarness } from "../stories/ControlHarness";
import { makeControl } from "../stories/controls";
import { componentDocs, OSC_SOURCE } from "../stories/docs";

const SLOTS = [
  { id: "morning", time: "07:00", label: "Morning · calm", quiet: false },
  { id: "day", time: "12:00", label: "Day · live data", quiet: false },
  { id: "evening", time: "18:00", label: "Evening · warm", quiet: false },
  { id: "night", time: "22:00", label: "Night · idle", quiet: true },
];

const control = makeControl({
  type: "schedule",
  id: "today",
  label: "Today",
  address: "/show/schedule",
  slots: SLOTS,
});

interface Args {
  value: ControlValue;
  disabled?: boolean;
  width: number;
  height: number;
  studio?: boolean;
}

function ScheduleStory(args: Args) {
  return <ControlHarness control={control} {...args} />;
}

const meta = {
  title: "Controls/Schedule",
  component: ScheduleStory,
  args: { value: { slots: SLOTS, active: "day", now: "14:20" }, width: 360, height: 260 },
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose:
            "The day of a permanent installation: which scene runs when, and what is on now. Schema type `schedule`.",
          use: ["Lobbies and offices that change through the day by themselves."],
          avoid: ["Changing the scene by hand — Scene List."],
          anatomy: [
            "Header: label + the installation's clock",
            "24 h timeline: lit slots, dim quiet hours, now marker",
            "Slots: start, scene, LED on the one that is on",
          ],
          behaviour: [
            "The schedule runs in the installation, so it goes on without a pult. It reports `<address>/slots` (id, HH:MM, name, quiet 0 | 1 for each slot), `/now <HH:MM>` once a minute and `/active <id>`.",
            `Tapping a slot jumps to it: \`<address>/active <id>\` — ${OSC_SOURCE}. By default only a studio session may (\`jump: "studio"\`, also checked by the bridge); \`jump: "control"\` lets whoever is in control.`,
            "The last slot runs past midnight until the first one starts.",
          ],
          a11y: ["The timeline reads the time and the running scene; slots are buttons only when they can be tapped."],
          content: ["Scene name ≤ 24 characters."],
          figma: { component: "Schedule", node: "356:1075" },
        }),
      },
    },
  },
} satisfies Meta<typeof ScheduleStory>;

export default meta;
type Story = StoryObj<typeof meta>;

/** A client sees the day; slots are not buttons. */
export const Today: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByLabelText("12:00 Day · live data, on now")).toBeVisible();
    await expect(canvas.queryByRole("button")).toBeNull();
  },
};
/** In a studio session a tap jumps to the slot. */
export const Studio: Story = {
  args: { studio: true },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "18:00 Evening · warm" }));
    await expect(await canvas.findByText("OSC → /show/schedule/active evening")).toBeVisible();
  },
};
export const NotReported: Story = { args: { value: { slots: [], active: null, now: null } } };
export const ViewOnly: Story = { args: { disabled: true } };
