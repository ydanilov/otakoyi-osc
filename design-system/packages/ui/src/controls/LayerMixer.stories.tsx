import type { ControlValue } from "@osc/controls";
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect, userEvent } from "storybook/test";
import { ControlHarness } from "../stories/ControlHarness";
import { makeControl } from "../stories/controls";
import { componentDocs, OSC_SOURCE } from "../stories/docs";

const control = makeControl({
  type: "layerMixer",
  id: "mixer",
  label: "Layers",
  address: "/show/layer",
  layers: [1, 2, 3, 4, 5, 6].map((n) => ({ id: String(n), label: `L${n}` })),
});

interface Args {
  value: ControlValue;
  disabled?: boolean;
  width: number;
  height: number;
}

function LayerMixerStory(args: Args) {
  return <ControlHarness control={control} {...args} />;
}

const meta = {
  title: "Controls/Fader Bank Compact",
  component: LayerMixerStory,
  args: { value: {
      levels: { 1: 0.8, 2: 0.55, 3: 0.6, 4: 0.7, 5: 0.35, 6: 0.9 },
      muted: ["3"],
      solo: ["2"],
    }, width: 360, height: 308 },
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose:
            "Four to eight layers in the width of one panel, each with Mute and Solo. Schema type `layerMixer`.",
          use: ["VJ tablets with many layers."],
          avoid: ["Up to four layers with room to spare — Fader Bank: its faders are easier to hit."],
          dont: ["Don't use it on a lobby pult."],
          anatomy: ["Label", "Inset track with a lit fill", "Light thumb", "M (Mute)", "S (Solo)"],
          behaviour: [
            `Each layer has its own addresses: \`<address>/<layer>/level\` 0–1, \`/mute\` and \`/solo\` 1 | 0. Only what changed is sent — ${OSC_SOURCE}.`,
            "Faders are relative: a touch changes nothing, two fingers move five times slower, a double-tap resets.",
            "Mute greys the fill and keeps the level. Solo only sets its flag: the installation mutes the others.",
          ],
          a11y: ["Faders are adjustable in steps of 5 %; M and S are switches named after their layer."],
          content: ["Layer label ≤ 3 characters."],
          figma: { component: "Fader Bank Compact", node: "356:1016" },
        }),
      },
    },
  },
} satisfies Meta<typeof LayerMixerStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SixLayers: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("switch", { name: "Mute L1" }));
    await expect(await canvas.findByText("OSC → /show/layer/1/mute 1")).toBeVisible();
    await userEvent.click(canvas.getByRole("switch", { name: "Solo L2" }));
    await expect(await canvas.findByText("OSC → /show/layer/2/solo 0")).toBeVisible();
  },
};
export const ViewOnly: Story = { args: { disabled: true } };
