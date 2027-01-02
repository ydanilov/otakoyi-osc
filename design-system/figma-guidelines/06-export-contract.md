# Export contract

The exporter reads the client page literally. Follow these names exactly.

## Page and frames

- One page per client: `Client · <Name>`. Start by duplicating `Client · Template`.
- One top-level frame per pult page and form factor: `<pult-id> / phone / <page-id>` and `<pult-id> / tablet / <page-id>`, left to right in swipe order.
- Prototype screens named `Phone / …` or `Tablet / …` also export when they contain a `Pult Header` with `Mode=Control`. The active `Screen Tab` names the page.
- In such a screen, keep the controls in a child frame named `Pult` (phone) or `Console` (tablet).

## Control ids

- The layer name of a control instance is its id. Use lowercase letters, digits, `-` and `_`: `hue-drift`.
- Use the same id for the same control on phone and tablet.
- Do not leave the component name ("Fader") as the layer name.
- Do not repeat an id inside one pult.

DO: layer `brightness`, `Label` = "Brightness".
DON'T: layer `Fader 2`, `Label` = "Brightness".

## OSC annotation

Every control needs a Dev Mode annotation in the category **OSC**, on the instance or on the panel around it. Annotating one form factor is enough.

```text
**/wall/brightness** `float 0–1` · 60 Hz · feedback ✓ · default=0.6
**/wall/mode** `"ambient" | "react" | "show"` · feedback ✓
**/wall/logo**, **/wall/audio-react** → `1 | 0` · feedback ✓
**/mix/layer/{1–4}/opacity** `float 0–1` · **/mix/layer/{1–4}/on** `1 | 0`
**/scene** `int 1–4` · crossfade=1.5s
**/light/color/{h,s,b}** · feedback ✓
```

- Bold the address and put its type and range in backticks.
- Write extra settings as `key=value`: `min`, `max`, `step`, `curve`, `default`, `unit`, `response`, `holdMs`, `studioOnly`.
- The words "absolute" and "relative" in an annotation do not change the control. The `Mode` variant does. See `02-choosing-controls.md`.
- The number of options drawn must equal the number of values in the annotation.
- Copy every address from the installation's OSC contract. An address outside the contract stops the export.
- If you do not have the contract, add a first line `draft — confirm against otakoyi/osc-contract.json` and tell the designer. Do not present guessed addresses as final.

## Depends on

Use the category **Depends on** for conditions, one per line:

```text
when audio-react is on
when mode = show
```

Any other line is a note for people and changes nothing in the config.

## Boundaries

- Do not write component documentation in Figma. It lives in Storybook. Client pages carry only facts about that build.
- Do not rename a component, variant or property to make a page easier. Ask the designer.
