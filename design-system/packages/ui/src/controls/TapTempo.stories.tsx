import type { ControlValue } from "@osc/controls";
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect, userEvent } from "storybook/test";
import { ControlHarness } from "../stories/ControlHarness";
import { makeControl } from "../stories/controls";
import { componentDocs, OSC_SOURCE } from "../stories/docs";

const control = makeControl({ type: "tapTempo", id: "tempo", label: "Tempo", address: "/show/tempo" });

interface Args {
  value: ControlValue;
  disabled?: boolean;
  width: number;
  height: number;
}

function TapTempoStory(args: Args) {
  return <ControlHarness control={control} {...args} />;
}

const meta = {
  title: "Controls/Tap Tempo",
  component: TapTempoStory,
  args: { value: { bpm: 128, beat: 1, sync: true }, width: 360, height: 254 },
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose: "Sets the tempo of a live show by tapping along. Schema type `tapTempo`.",
          use: ["Visuals that move on the beat, without a tempo from the DJ desk."],
          avoid: ["A speed that is not a tempo — Fader."],
          dont: ["Don't show it on a lobby pult."],
          anatomy: [
            "Header: label + SYNC, or the number of taps",
            "Inset display: BPM with one decimal, one dot per beat",
            "−, TAP, +",
          ],
          behaviour: [
            "Four taps set the BPM (the mean of up to eight); two seconds without a tap start over. − / + move it by `step` (0.1).",
            `Sends \`<address>/bpm\` (float) — ${OSC_SOURCE}.`,
            "The dots run on the installation's clock (`<address>/beat` 1…`beats`) and stay dark without one. While tapping they count the taps.",
            "`<address>/sync 1` shows SYNC: the installation follows the music. Tapping still sends a BPM; the installation decides what wins.",
          ],
          a11y: ["The BPM is announced when it changes. A tap counts on touch down."],
          figma: { component: "Tap Tempo", node: "355:910" },
        }),
      },
    },
  },
} satisfies Meta<typeof TapTempoStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Synced: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Faster by 0.1" }));
    await expect(await canvas.findByText("OSC → /show/tempo/bpm 128.1")).toBeVisible();
  },
};
/** Four taps, about 300 ms apart, set a tempo. */
export const Tapping: Story = {
  args: { value: { bpm: 120, beat: 0, sync: false } },
  play: async ({ canvas }) => {
    const tap = await canvas.findByRole("button", { name: "Tap the tempo" });
    for (let i = 0; i < 4; i++) {
      if (i) await new Promise((r) => setTimeout(r, 300));
      await userEvent.click(tap);
      if (i === 1) await expect(await canvas.findByText(/^TAP \d \/ 4$/)).toBeVisible();
    }
    await expect(await canvas.findByText(/^OSC → \/show\/tempo\/bpm [\d.]+$/)).toBeVisible();
  },
};
export const ViewOnly: Story = { args: { disabled: true } };
