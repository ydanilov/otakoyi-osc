# Review checklist

Check every line before you report a client page as done. Report failures. Do not hide them.

## Composition

- [ ] Both phone and tablet exist, with the same tabs, ids and labels.
- [ ] No pult screen scrolls. No control is smaller than in the library.
- [ ] `live` parameters are on the first screen of their tab.
- [ ] No `setup`, `hidden` or `/system/*` parameter is on the pult.
- [ ] Panels have no titles unless the purpose is unclear without one.

## Components

- [ ] Every control is a library instance. Nothing is detached or redrawn.
- [ ] No component from "Not exported from a pult page" in `02-choosing-controls.md` is used as a control.
- [ ] Every fader or knob with `Mode=Relative` controls something that expects changes, not a level.
- [ ] Blackout, restart and similar actions use `Hold to Confirm`.
- [ ] Every switch is `Menu Switch`. Every colour picker is `Style=Square`.

## Visual

- [ ] Every colour comes from a `Theme` variable.
- [ ] Glow appears only on lit values.
- [ ] No raised panel sits inside another raised panel.
- [ ] Dark and Light both work with the client's brand mode.

## Export

- [ ] Every control layer has a real id, not a component name.
- [ ] Every control has an OSC annotation with an address from the contract, or is clearly marked draft.
- [ ] Option counts match the annotation.
- [ ] Labels are final, within the length limits and in sentence case.

## How to report

Say in this order: what you built, what you could not map, what you assumed, and what the designer must decide.
