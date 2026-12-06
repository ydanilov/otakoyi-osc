import type { Meta, StoryObj } from "@storybook/react-native-web-vite";
import { expect, fn, userEvent, waitFor, within } from "storybook/test";
import { NODES, nodeById, type NodeId } from "./flow";
import { Prototype } from "./Prototype";

/**
 * Every screen of the client's journey, each a story that opens the clickable prototype on that
 * screen. The Journey map page links here; `flow.ts` is the one list of screens and transitions.
 */
const meta = {
  title: "Journey/Screens",
  component: Prototype,
  args: { autoAdvance: false, simulate: "none", demo: false, still: false, onNavigate: fn() },
  argTypes: {
    start: { control: "select", options: NODES.map((n) => n.id) },
    simulate: { control: "inline-radio", options: ["none", "connection drops"] },
  },
  parameters: {
    layout: "fullscreen",
    // Opens in the iPhone frame; switch to iPad, browser or a free width in the toolbar.
    frame: "iphone",
    docs: {
      story: { inline: false, height: "900px" },
      description: {
        component:
          "Each screen of the journey at its starting state, in a device frame. Every screen is live: tap through and the prototype moves along the Journey map. Switch the frame to iPad to see the tablet presentations (drawer, inspector, form sheets).",
      },
    },
  },
} satisfies Meta<typeof Prototype>;

export default meta;
type Story = StoryObj<typeof meta>;

const screen = (id: NodeId): Story => {
  const n = nodeById(id);
  return {
    name: n.title,
    args: { start: id },
    parameters: {
      docs: {
        description: {
          story: `${n.job} iPhone: ${n.presentation.phone.toLowerCase()}. iPad: ${n.presentation.tablet.toLowerCase()}. Route \`${n.route}\`${n.state ? ` (${n.state})` : ""}.`,
        },
      },
    },
  };
};

/** Pult pages mount Skia canvases; the first paint can take several seconds on CI. */
const SLOW = { timeout: 8000 };

export const Connect = screen("connect");
export const Scan = screen("scan");
export const EnterAddress = screen("manual");
export const Loading = screen("loading");
export const CantConnect = screen("loading-error");
export const Pult = screen("pult");
export const Settings = screen("settings");
export const Installation = screen("installation");
export const ConnectionLost = screen("lost");
export const PairAnotherDevice = screen("pairing");

/**
 * The happy path a first-time client takes with the demo, as an interaction test: every step
 * clicks the control the Journey map names and checks the prototype arrived where the map says.
 */
export const DemoWalkthrough: Story = {
  name: "Walkthrough · Try the demo",
  args: { start: "connect", autoAdvance: true },
  play: async ({ canvasElement, args }) => {
    const c = within(canvasElement);
    const at = (id: NodeId) =>
      waitFor(() => expect(c.getByTestId(`journey-${id}`)).toBeTruthy(), SLOW);
    await userEvent.click(await c.findByRole("button", { name: /Try the demo/ }));
    await at("loading");
    await at("pult");
    await userEvent.click(await c.findByRole("button", { name: "Settings" }, SLOW));
    await at("settings");
    // The toolbar's close button names what it closes ("Close Settings").
    await userEvent.click(await c.findByRole("button", { name: /^Close/ }));
    await at("pult");
    await userEvent.click(await c.findByRole("button", { name: "Installation" }));
    await at("installation");
    await expect(args.onNavigate).toHaveBeenCalledWith({
      from: "pult",
      to: "installation",
      trigger: "Installation",
    });
  },
};

/** The recovery path: a wrong PIN is answered inline on the client's screen, then Retry. */
export const WrongPinWalkthrough: Story = {
  name: "Walkthrough · Wrong PIN",
  args: { start: "connect", autoAdvance: true },
  play: async ({ canvasElement }) => {
    const c = within(canvasElement);
    const at = (id: NodeId) =>
      waitFor(() => expect(c.getByTestId(`journey-${id}`)).toBeTruthy(), SLOW);
    await userEvent.click(await c.findByRole("button", { name: /Enter address and PIN/ }));
    await at("manual");
    // The PIN field is a secure (password) input, so it has no textbox role.
    const [address, pin] = Array.from(canvasElement.querySelectorAll("input"));
    await userEvent.type(address!, "aurora-hall.local");
    await userEvent.type(pin!, "0000");
    await userEvent.click(c.getByRole("button", { name: "Connect" }));
    await at("loading");
    await at("loading-error");
    await expect(c.getByText("Wrong PIN")).toBeTruthy();
    await userEvent.click(c.getByRole("button", { name: "Retry" }));
    await at("loading");
    await at("pult");
  },
};
