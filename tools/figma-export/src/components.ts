/**
 * Library component → exporter role. Component and variant names are exporter API (ADR-014):
 * renaming a component in the Figma library needs an update here in the same PR.
 *
 * - `control`: the instance becomes one schema control (`type`).
 * - `container`: the exporter looks inside; an OSC annotation on it is shared by the controls in it.
 * - `chrome`: app chrome and decoration drawn by the app itself; skipped with its children.
 */

export type ComponentRole =
  | { role: "control"; type: string; note?: string }
  | { role: "container"; note?: string }
  | { role: "chrome" };

const control = (type: string, note?: string): ComponentRole => ({ role: "control", type, note });
const container = (note?: string): ComponentRole => ({ role: "container", note });
const chrome: ComponentRole = { role: "chrome" };

export const COMPONENTS: Record<string, ComponentRole> = {
  // Controls (design-system/packages/ui/src/controls)
  Fader: control("fader", "Mode=Absolute|Relative|Crossfade → mode; Orientation → orientation"),
  Knob: control("knob", "Mode=Absolute|Relative|Color → mode absolute|relative|hue; Size → size"),
  "XY Pad": control("xy"),
  Thumbstick: control("thumbstick"),
  Gyroscope: control("gyroscope", "keys: range=<degrees>"),
  Meter: control("meter", "address = feedback"),
  Toggle: control("toggle", "style button; Size → size"),
  "Menu Switch": control("toggle", "style switch (the only switch)"),
  Switch: control("toggle", "retired big switch: read as style switch on older pages"),
  "List Row": control("toggle", "Trailing=Switch only: style switch, label = Title"),
  "Group Button": control("toggle", "outside a Button Group (e.g. a channel strip's power)"),
  Pad: control("button", "Size → size"),
  Button: control("button"),
  "Hold to Confirm": control("holdToConfirm"),
  Segmented: control("segmented", "inside a Scene Bar: sceneList"),
  "Button Group": control("buttonGroup", "Group Button children → buttons"),
  "Button Grid": control("buttonGrid"),
  "Scene List": control("sceneList"),
  Label: control("label", "address = feedback"),
  "Color Picker": control("colorPicker"),
  Mic: control("mic", "outputs from the annotated addresses <prefix>/level|bands|beat"),
  "Prompt Presets": control("prompt"),
  "Prompt Mix": control("prompt", "sets blend on the page's prompt control"),
  "Image Upload": control("image"),
  Camera: control("camera", "address = prefix of /on, /facing, /torch"),
  "Cue List": control("cueList", "cues from the quoted options on <address>/go"),
  "Tap Tempo": control("tapTempo", "keys: min, max, step, default, beats"),
  "Audio Gain": control("audioGain", "range on <address>/gain in dB"),
  Crossfader: control("crossfader", "deck names from the captions"),
  "Media Queue": control("mediaQueue", "the installation reports the items"),
  "Fader Bank Compact": control("layerMixer", "one layer per strip"),
  Schedule: control("schedule", "slots as drawn; keys: quiet=HH:MM, jump"),
  Unsupported: chrome,

  // Containers and patterns (built from config by the pult renderer)
  "Console Panel": container("Title = panel title (fallback id for unnamed controls)"),
  "List Card": container("one toggle per List Row"),
  Section: container(),
  "Fader Bank": container(),
  "Channel Strip": container("fader + power toggle"),
  "Knob Group": container(),
  "Knob Row": container(),
  "Layer Toggles": container(),
  "Camera Control": container(),
  "Scene Bar": container("Segmented inside → sceneList"),
  "Show Actions": container(),
  Mix: container(),
  "Stepper Group": container(),

  // Chrome: drawn by the app, not part of the config
  "Status Bar": chrome,
  "Home Indicator": chrome,
  "Pult Header": chrome,
  "Tab Bar": chrome,
  "Screen Tab": chrome,
  "Page Dots": chrome,
  "Pult Select": chrome,
  "Top Bar": chrome,
  "Nav Item": chrome,
  Connection: chrome,
  "Icon Button": chrome,
  Badge: chrome,
  Divider: chrome,
  Chip: chrome,
  Note: chrome,
  "Info Card": chrome,
  "Stat Tile": chrome,
  Loader: chrome,
  Toast: chrome,
  Scrim: chrome,
  "Brand Mark": chrome,
  Wordmark: chrome,
  "Touch Light": chrome,
  Backdrop: chrome,
  "Client Logo": chrome,
  "Prompt Preset": chrome,
  "Prompt Field": chrome,
  "Master Bar": chrome,
  "Quick Action": chrome,
  "Installation Actions": chrome,
  "Debug Row": chrome,
  "OSC Log": chrome,
  "Debug Tag": chrome,
  "Debug HUD": chrome,
};

export function roleOf(component: string | undefined): ComponentRole | undefined {
  if (!component) return undefined;
  if (component.startsWith("Icon/")) return chrome;
  return COMPONENTS[component];
}

/**
 * Console-Panel patterns (Figma Patterns page) → page `panels[].pattern` (ADR-014). The outermost
 * pattern instance around controls becomes one panel; a bare Console Panel is a `stack`, a List
 * Card of switch rows a `list`.
 */
export const PANEL_PATTERNS: Record<string, string> = {
  "Fader Bank": "faderBank",
  "Knob Group": "knobGroup",
  "Knob Row": "knobRow",
  "Layer Toggles": "layerToggles",
  "Camera Control": "cameraControl",
  "Scene Bar": "sceneBar",
  "Show Actions": "showActions",
  Mix: "stack",
  "Console Panel": "stack",
  "List Card": "list",
};

/** Glyphs that are part of a component's own chrome, never a control's icon. */
export const DECORATIVE_ICONS = new Set([
  "arrows-clockwise",
  "caret-down",
  "caret-right",
  "caret-left",
  "minus",
  "plus",
  "check",
]);
