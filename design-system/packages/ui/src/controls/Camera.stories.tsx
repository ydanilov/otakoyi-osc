import type { ControlValue } from "@osc/controls";
import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect, userEvent, waitFor } from "storybook/test";
import { ControlHarness } from "../stories/ControlHarness";
import { makeControl } from "../stories/controls";
import { componentDocs, OSC_SOURCE } from "../stories/docs";
import { storyCamera } from "../stories/camera";
import type { ControlServices } from "../platform/services";

const DENIED: Partial<ControlServices> = {
  camera: {
    ...storyCamera,
    permission: async () => "denied",
    requestPermission: async () => false,
    openSettings: () => {},
  },
};
const BROKEN: Partial<ControlServices> = {
  cameraFeed: { send: () => Promise.reject(new Error("offline")) },
};

const control = makeControl({ type: "camera", id: "camera", label: "Camera", address: "/show/camera" });

interface Args {
  value: ControlValue;
  disabled?: boolean;
  width: number;
  height: number;
  services?: Partial<ControlServices>;
}

function CameraStory(args: Args) {
  return <ControlHarness control={control} {...args} />;
}

const meta = {
  title: "Controls/Camera",
  component: CameraStory,
  args: { value: { on: false, facing: "back", torch: false }, width: 358, height: 310 },
  parameters: {
    docs: {
      description: {
        component: componentDocs({
          purpose:
            "Shows the phone's camera in the installation, live. Schema type `camera`.",
          use: ["Guests or a host appearing on the wall for a moment."],
          avoid: ["A still picture — Image Upload.", "A fixed camera — connect it to the installation computer."],
          do: ["Tell people when their picture is on the wall."],
          anatomy: [
            "Header: label, camera and quality, Menu Switch",
            "16:9 preview in a raised card: exactly what the installation receives",
            "Torch (back camera only) and Flip over the preview",
            "Message line; Open Settings when access is denied",
          ],
          behaviour: [
            `Sends \`<address>/on\` 1 | 0, \`/facing\` "back" | "front" and \`/torch\` 1 | 0 — ${OSC_SOURCE}.`,
            "The picture does not travel over OSC: JPEG frames go to the bridge, and the installation reads them on the same computer at `http://127.0.0.1:<bridge port>/camera/<pult>/<control>.mjpg`. Only the newest frame is kept, in memory; nothing is recorded.",
            "One frame is on its way at a time, so a slow network lowers the frame rate instead of adding delay.",
            "It stops when the app goes to the background, the page is left or control is lost. The bridge switches it off after 5 seconds without a frame.",
            "The front camera is mirrored, in the preview and on the wall.",
          ],
          a11y: ["The switch is named “<label>: show on the installation”; Flip and Torch say what they will do."],
          figma: {
            component: "Camera",
            node: "215:862",
            variants: [
              ["State=Off", "switch off"],
              ["State=Back / Front", "switch on, `facing`"],
              ["State=Back · Torch", "`torch: true`"],
              ["State=Permission denied", "`CameraInput.permission()` denied"],
              ["State=View only", "`disabled`"],
            ],
          },
        }),
      },
    },
  },
} satisfies Meta<typeof CameraStory>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Off: Story = {
  play: async ({ canvas }) => {
    await expect(
      await canvas.findByText("Turn on to show the camera on the installation."),
    ).toBeVisible();
  },
};
/** Switched on: torch, then flip — which also switches the torch off. */
export const Live: Story = {
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("switch"));
    await expect(await canvas.findByText("Back · 720p")).toBeVisible();
    await userEvent.click(await canvas.findByRole("button", { name: "Turn the torch on" }));
    await expect(await canvas.findByText("Back · torch")).toBeVisible();
    await userEvent.click(canvas.getByRole("button", { name: "Use the front camera" }));
    await expect(await canvas.findByText("Front · 720p")).toBeVisible();
    await expect(canvas.queryByRole("button", { name: /torch/ })).toBeNull();
  },
};
export const PermissionDenied: Story = {
  args: { services: DENIED, height: 346 },
  play: async ({ canvas }) => {
    await expect(await canvas.findByText("Camera access is off for Otakoyi.")).toBeVisible();
    // The button moves under the card once the cell is measured.
    await waitFor(() =>
      expect(canvas.getByRole("button", { name: "Open Settings" })).toBeVisible(),
    );
  },
};
/** The bridge stopped answering: the camera is released and says so. */
export const ConnectionLost: Story = {
  args: { services: BROKEN },
  play: async ({ canvas }) => {
    await userEvent.click(await canvas.findByRole("switch"));
    await waitFor(
      () => expect(canvas.getByText(/isn’t receiving the camera/)).toBeVisible(),
      { timeout: 4000 },
    );
  },
};
export const ViewOnly: Story = {
  args: { disabled: true, value: { on: true, facing: "back", torch: false } },
};
