import type { ControlValue } from "@osc/controls";
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect, userEvent } from "storybook/test";
import { ControlHarness } from "../stories/ControlHarness";
import { makeControl } from "../stories/controls";
import { componentDocs, OSC_SOURCE } from "../stories/docs";

const ITEMS = [
  { id: "lumen", title: "Sponsor reel · Lumen", seconds: 90, image: "sample-wall.png" },
  { id: "keynote", title: "Keynote intro", seconds: 20 },
  { id: "ledger", title: "Partner loop · Ledger", seconds: 120 },
  { id: "break", title: "Break countdown", seconds: 300 },
];

const control = makeControl({ type: "mediaQueue", id: "queue", label: "Queue", address: "/show/queue", items: ITEMS });

interface Args {
  value: ControlValue;
  disabled?: boolean;
  width: number;
  height: number;
}

function MediaQueueStory(args: Args) {
  return <ControlHarness control={control} {...args} />;
}

const meta = {
  title: "Controls/Media Queue",
  component: MediaQueueStory,
  args: { value: { items: ITEMS, playing: "lumen", position: 42, paused: false }, width: 360, height: 264 },
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose:
            "What plays now and what is next on a lobby screen or a sponsor loop. Schema type `mediaQueue`.",
          use: ["Playlists whose order changes during the day."],
          avoid: ["One picture at a time — Image Upload.", "Cues fired by hand — Cue List."],
          anatomy: [
            "Header: label + place in the queue",
            "Now playing: picture, title, time, pause, progress",
            "Up next (inset): grip, title, length",
          ],
          behaviour: [
            "The queue belongs to the installation, which reports it: `<address>/items` (id, title, seconds, picture for each item), `/playing <id>`, `/position <seconds>` about once a second, `/paused`.",
            `Pause sends \`<address>/paused 1 | 0\`. Dropping an item sends the whole new order as ids: \`<address>/order\` — ${OSC_SOURCE}.`,
            "An item the installation added in the meantime is kept at the end.",
            "A long queue scrolls inside the list; the pult page does not.",
          ],
          a11y: ["Rows have Move up and Move down actions instead of the drag."],
          content: ["Titles take one line, then an ellipsis."],
          figma: { component: "Media Queue", node: "356:985" },
        }),
      },
    },
  },
} satisfies Meta<typeof MediaQueueStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Playing: Story = {
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("0:42 / 1:30")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Pause" }));
    await expect(await canvas.findByText("OSC → /show/queue/paused 1")).toBeVisible();
    await expect(canvas.getByRole("button", { name: "Resume" })).toBeVisible();
  },
};
export const Empty: Story = {
  args: { value: { items: [], playing: null, position: 0, paused: false } },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Nothing up next")).toBeVisible();
  },
};
export const ViewOnly: Story = { args: { disabled: true } };
