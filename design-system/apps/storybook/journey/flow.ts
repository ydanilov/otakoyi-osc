/**
 * The app's journey as data: every screen and surface a client can reach, and every way between
 * them. One source for three things:
 * - the Journey map page (nodes, arrows, the transitions table),
 * - the clickable prototype (`Prototype.tsx` moves only along these edges),
 * - `flow.test.ts`, which fails when an app route has no node, an edge points nowhere, or a screen
 *   cannot be reached from the first one.
 *
 * Routes are the files in `apps/mobile/src/app` (expo-router); `state` tells apart the states of
 * one route that read as different screens (loading vs. can't connect, the two dialogs).
 */

export type NodeId =
  | "connect"
  | "scan"
  | "manual"
  | "loading"
  | "loading-error"
  | "pult"
  | "settings"
  | "installation"
  | "pairing"
  | "lost";

export type Stage = "Pair" | "Connect" | "Control" | "Around the pult";

export interface JourneyNode {
  id: NodeId;
  title: string;
  stage: Stage;
  /** The expo-router route file in `apps/mobile/src/app`. */
  route: string;
  /** Route state that makes this a distinct screen (query param or phase). */
  state?: string;
  /** How it is presented on iPhone · on iPad (Apple HIG presentations). */
  presentation: { phone: string; tablet: string };
  /** One sentence: what the client does here. */
  job: string;
  /** Export name of the screen's story in `Journey.stories.tsx` (story id `journey-screens--<kebab>`). */
  story: string;
  /** Grid position on the map: column (left → right) and row. */
  at: [col: number, row: number];
}

export interface JourneyEdge {
  from: NodeId;
  to: NodeId;
  /**
   * What the client does: the label of the button or the gesture. When it is a button, the
   * prototype's control has exactly this accessible name (the play test clicks it by name).
   */
  trigger: string;
  /** A system event, not a tap (the prototype exposes it as a story arg instead). */
  event?: boolean;
  /** The rule behind the transition, for the table. */
  rule?: string;
}

export const NODES: JourneyNode[] = [
  {
    id: "connect",
    title: "Connect",
    stage: "Pair",
    route: "connect",
    presentation: { phone: "Screen", tablet: "Screen, two columns" },
    job: "Chooses how to pair: scan the installation's QR, type its address, or try the demo.",
    story: "Connect",
    at: [0, 1],
  },
  {
    id: "scan",
    title: "Scan pairing QR",
    stage: "Pair",
    route: "scan",
    presentation: { phone: "Full-screen modal", tablet: "Full-screen modal" },
    job: "Points the camera at the QR the installation shows.",
    story: "Scan",
    at: [1, 0],
  },
  {
    id: "manual",
    title: "Enter address and PIN",
    stage: "Pair",
    route: "manual",
    presentation: { phone: "Sheet, 62 % / large", tablet: "Form sheet" },
    job: "Types the address and 4-digit PIN when the camera can't scan.",
    story: "EnterAddress",
    at: [1, 2],
  },
  {
    id: "loading",
    title: "Client loading",
    stage: "Connect",
    route: "loading",
    state: "connecting",
    presentation: { phone: "Screen", tablet: "Screen" },
    job: "Waits on the client's own splash while the bridge handshake runs.",
    story: "Loading",
    at: [2, 1],
  },
  {
    id: "loading-error",
    title: "Can't connect",
    stage: "Connect",
    route: "loading",
    state: "error",
    presentation: { phone: "Inline on the loading screen", tablet: "Inline on the loading screen" },
    job: "Reads what went wrong and retries, or corrects the address and PIN.",
    story: "CantConnect",
    at: [2, 2],
  },
  {
    id: "pult",
    title: "Pult",
    stage: "Control",
    route: "pult",
    presentation: { phone: "Screen, never scrolls", tablet: "Screen, never scrolls" },
    job: "Controls the installation; screens swipe sideways, never up and down.",
    story: "Pult",
    at: [3, 1],
  },
  {
    id: "settings",
    title: "Settings",
    stage: "Around the pult",
    route: "settings",
    presentation: { phone: "Sheet, large", tablet: "Drawer from the left" },
    job: "Pairs another device, sets haptics and keep-awake, forgets the installation.",
    story: "Settings",
    at: [4, 0],
  },
  {
    id: "installation",
    title: "Installation",
    stage: "Around the pult",
    route: "installation",
    presentation: { phone: "Sheet, large", tablet: "Trailing inspector, no dimming" },
    job: "Sees the installation's status, runs quick actions and modes, switches pults.",
    story: "Installation",
    at: [4, 1],
  },
  {
    id: "lost",
    title: "Connection lost",
    stage: "Around the pult",
    route: "dialog",
    state: "kind=lost",
    presentation: { phone: "Sheet, medium", tablet: "Form sheet" },
    job: "Waits while the app reconnects, or forgets the installation.",
    story: "ConnectionLost",
    at: [4, 2],
  },
  {
    id: "pairing",
    title: "Pair another device",
    stage: "Around the pult",
    route: "dialog",
    state: "kind=pairing",
    presentation: { phone: "Sheet, medium; grows to large", tablet: "Form sheet" },
    job: "Shows this installation's pairing QR for a second phone or tablet.",
    story: "PairAnotherDevice",
    at: [3, 0],
  },
];

export const EDGES: JourneyEdge[] = [
  { from: "connect", to: "scan", trigger: "Scan pairing QR" },
  { from: "connect", to: "manual", trigger: "Enter address and PIN" },
  {
    from: "connect",
    to: "loading",
    trigger: "Try the demo",
    rule: "The demo runs a simulated installation on the device; no bridge, no PIN.",
  },
  {
    from: "scan",
    to: "loading",
    trigger: "QR recognised",
    event: true,
    rule: "Only an Otakoyi pairing link connects; any other code shows a hint and keeps scanning.",
  },
  { from: "scan", to: "connect", trigger: "Close" },
  {
    from: "manual",
    to: "loading",
    trigger: "Connect",
    rule: "Address and a 4-digit PIN are checked in the form before anything is sent.",
  },
  { from: "manual", to: "connect", trigger: "Cancel" },
  {
    from: "loading",
    to: "pult",
    trigger: "Handshake done",
    event: true,
    rule: "Shown for at least ~600 ms so the client's brand registers; no maximum.",
  },
  {
    from: "loading",
    to: "loading-error",
    trigger: "No answer or wrong PIN",
    event: true,
    rule: "Problems appear inline on the client's screen, never as an alert at startup.",
  },
  { from: "loading-error", to: "loading", trigger: "Retry" },
  {
    from: "loading-error",
    to: "manual",
    trigger: "Enter address",
    rule: "The form opens with the address already filled in.",
  },
  {
    from: "pult",
    to: "settings",
    trigger: "Settings",
    rule: "Header button; the left edge swipe is a shortcut on phones only (iPad keeps that edge for the system).",
  },
  {
    from: "pult",
    to: "installation",
    trigger: "Installation",
    rule: "Header button; the right edge swipe is a shortcut on phone and tablet.",
  },
  {
    from: "pult",
    to: "lost",
    trigger: "Connection drops",
    event: true,
    rule: "Opens by itself and closes by itself when the bridge is back.",
  },
  { from: "settings", to: "pult", trigger: "Close" },
  {
    from: "settings",
    to: "pairing",
    trigger: "Show pairing QR on installation",
    rule: "Not in the demo: it runs on this device only.",
  },
  {
    from: "settings",
    to: "connect",
    trigger: "Pair another installation",
    rule: "Back to Connect to scan another installation's QR.",
  },
  {
    from: "settings",
    to: "connect",
    trigger: "Exit demo",
    rule: "In the demo the account row leaves the simulated installation.",
  },
  {
    from: "settings",
    to: "connect",
    trigger: "Forget this installation",
    rule: "The pairing is deleted; the next launch starts at Connect.",
  },
  { from: "installation", to: "pult", trigger: "Close" },
  { from: "pairing", to: "settings", trigger: "Done" },
  { from: "lost", to: "pult", trigger: "OK" },
  { from: "lost", to: "connect", trigger: "Forget" },
];

export const ENTRY: NodeId = "connect";

export const nodeById = (id: NodeId): JourneyNode => {
  const n = NODES.find((x) => x.id === id);
  if (!n) throw new Error(`unknown journey node ${id}`);
  return n;
};

export const edgesFrom = (id: NodeId): JourneyEdge[] => EDGES.filter((e) => e.from === id);

/** The edge a control with this label takes from `from` (the prototype navigates only this way). */
export function edgeFor(from: NodeId, trigger: string): JourneyEdge {
  const e = EDGES.find((x) => x.from === from && x.trigger === trigger);
  if (!e) throw new Error(`no journey edge "${trigger}" from ${from}`);
  return e;
}

/** Storybook id of a screen story: `journey-screens--<export name in kebab case>`. */
export const storyId = (n: JourneyNode): string =>
  `journey-screens--${n.story.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase()}`;

/** Every node reachable from the entry along the edges (breadth first). */
export function reachable(from: NodeId = ENTRY): Set<NodeId> {
  const seen = new Set<NodeId>([from]);
  const queue = [from];
  while (queue.length) {
    const id = queue.shift()!;
    for (const e of edgesFrom(id))
      if (!seen.has(e.to)) {
        seen.add(e.to);
        queue.push(e.to);
      }
  }
  return seen;
}
