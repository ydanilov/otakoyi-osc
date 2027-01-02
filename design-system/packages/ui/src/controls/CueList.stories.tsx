import type { ControlValue } from "@osc/controls";
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect, userEvent } from "storybook/test";
import { ControlHarness } from "../stories/ControlHarness";
import { makeControl } from "../stories/controls";
import { componentDocs, OSC_SOURCE } from "../stories/docs";

const control = makeControl({
  type: "cueList",
  id: "cues",
  label: "Cues",
  address: "/show/cues",
  cues: ["Q1 · Doors", "Q2 · Intro", "Q3 · Drop", "Q4 · Break"].map((label, i) => ({
    id: `q${i + 1}`,
    label,
  })),
});

interface Args {
  value: ControlValue;
  disabled?: boolean;
  width: number;
  height: number;
}

function CueListStory(args: Args) {
  return <ControlHarness control={control} {...args} />;
}

const meta = {
  title: "Controls/Cue List",
  component: CueListStory,
  args: { value: { cue: 1, next: 2 }, width: 360, height: 214 },
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose:
            "Cue stack for theatre, conferences and timed shows: the cue on stage, the next one, and GO. Schema type `cueList`.",
          use: ["A show that runs in a fixed order."],
          avoid: ["Scenes picked in any order — Scene List."],
          do: ["Write cues the way the crew calls them: “Q12 · Drop”."],
          dont: ["Don't put GO next to a control that is dragged."],
          anatomy: [
            "Header: label + place in the list",
            "Inset display: cue on stage (mono, bold) over the next one",
            "Back, GO (the one filled key), Skip",
          ],
          behaviour: [
            "GO fires the next cue and Back the one before: `<address>/go <value>`. Skip moves the pointer without firing: `<address>/next <value>`.",
            `A cue is sent by its \`value\` (default: its number in the list), so a repeated message never runs the show ahead — ${OSC_SOURCE}.`,
            "Feedback on `/go` and `/next` keeps every pult on the cue the installation is playing, whoever fired it.",
          ],
          a11y: ["GO reads the cue it will fire; the display announces changes."],
          content: ["Cue label ≤ 20 characters; it shrinks to 60 %, then truncates."],
          figma: { component: "Cue List", node: "355:889" },
        }),
      },
    },
  },
} satisfies Meta<typeof CueListStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Running: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("button", { name: "Go: Q3 · Drop" }));
    await expect(await canvas.findByText("OSC → /show/cues/go 3")).toBeVisible();
    await expect(canvas.getByText("Next Q4 · Break")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Back to Q2 · Intro" }));
    await expect(await canvas.findByText("OSC → /show/cues/go 2")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Skip Q3 · Drop" }));
    await expect(await canvas.findByText("OSC → /show/cues/next 4")).toBeVisible();
  },
};
export const NotStarted: Story = { args: { value: { cue: -1, next: 0 } } };
/** After the last cue GO has nothing to fire. */
export const End: Story = {
  args: { value: { cue: 3, next: 4 } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByRole("button", { name: "Go" })).toBeDisabled();
  },
};
export const ViewOnly: Story = { args: { disabled: true } };
