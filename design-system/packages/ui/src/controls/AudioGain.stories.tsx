import type { ControlValue } from "@osc/controls";
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect } from "storybook/test";
import { ControlHarness } from "../stories/ControlHarness";
import { makeControl } from "../stories/controls";
import { componentDocs, OSC_SOURCE } from "../stories/docs";

const control = makeControl({ type: "audioGain", id: "in", label: "Audio in", address: "/show/audio" });

interface Args {
  value: ControlValue;
  disabled?: boolean;
  width: number;
  height: number;
}

function AudioGainStory(args: Args) {
  return <ControlHarness control={control} {...args} />;
}

const meta = {
  title: "Controls/Audio Gain",
  component: AudioGainStory,
  args: { value: { gain: 6, level: 0.9 }, width: 360, height: 256 },
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose:
            "Sets up audio-reactive visuals in the room: the input level next to its gain. Schema type `audioGain`.",
          use: ["Sound check, before doors open."],
          avoid: ["Volume of the sound people hear — Fader.", "A level on its own — Meter."],
          do: ["Turn the gain until the loudest part reaches −6 dB."],
          anatomy: ["Header: label + held peak in dB", "Level Meter", "Gain Knob"],
          behaviour: [
            `The knob sends \`<address>/gain\` in dB (\`min\`…\`max\`, \`step\`) — ${OSC_SOURCE}.`,
            "The installation reports `<address>/level` (0–1, like any meter) about ten times a second; without it the header reads —.",
          ],
          a11y: ["The knob is adjustable and reads its dB; the meter is a progress bar."],
          figma: { component: "Audio Gain", node: "355:934" },
        }),
      },
    },
  },
} satisfies Meta<typeof AudioGainStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Level: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("−6 dB")).toBeVisible();
    await expect(canvas.getByText("6 dB")).toBeVisible();
  },
};
export const NoSignal: Story = { args: { value: { gain: 0, level: null } } };
export const TooLoud: Story = { args: { value: { gain: 18, level: 0.99 } } };
export const ViewOnly: Story = { args: { disabled: true } };
