import type { ControlValue } from "@osc/controls";
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect } from "storybook/test";
import { ControlHarness } from "../stories/ControlHarness";
import { makeControl } from "../stories/controls";
import { componentDocs, OSC_SOURCE } from "../stories/docs";

const control = makeControl({
  type: "crossfader",
  id: "mix",
  label: "Mix A / B",
  address: "/show/mix",
  a: { label: "Aurora", preview: "sample-wall.png" },
  b: { label: "Signal", preview: "sample-teal.png" },
});

interface Args {
  value: ControlValue;
  disabled?: boolean;
  width: number;
  height: number;
}

function CrossfaderStory(args: Args) {
  return <ControlHarness control={control} {...args} />;
}

const meta = {
  title: "Controls/Crossfader",
  component: CrossfaderStory,
  args: { value: {
      mix: 0.62,
      a: { label: "Aurora", image: "sample-wall.png" },
      b: { label: "Signal", image: "sample-teal.png" },
    }, width: 360, height: 244 },
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose:
            "Mixes two scenes with a picture of both. Schema type `crossfader`.",
          use: ["Live shows where the operator prepares B while A is on."],
          avoid: ["No pictures to show — Fader `mode: \"crossfade\"`, or the Mix pattern to pick scenes."],
          anatomy: ["Header: label + share of B", "Two previews with letter and scene name", "Fader"],
          behaviour: [
            `Sends \`<address>\` 0 (all A) … 1 (all B), the same as a crossfade fader — ${OSC_SOURCE}.`,
            "The installation names the decks: `<address>/a <name> [picture]`, `<address>/b <name> [picture]`. The picture is an asset path or URL. Until then the config's names and pictures are shown.",
            "The letter of the deck with more than half is lit.",
          ],
          a11y: ["Each preview reads its scene and whether it leads."],
          content: ["Scene name ≤ 14 characters."],
          figma: { component: "Crossfader", node: "356:955" },
        }),
      },
    },
  },
} satisfies Meta<typeof CrossfaderStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const LeaningB: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("62%")).toBeVisible();
    await expect(canvas.getByLabelText("Deck B: Signal, leading")).toBeVisible();
  },
};
/** The installation has not sent pictures. */
export const NoPictures: Story = {
  args: { value: { mix: 0.2, a: { label: "Aurora" }, b: { label: "Signal" } } },
};
export const ViewOnly: Story = { args: { disabled: true } };
