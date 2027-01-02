# Pult layout

## Order of work

1. List the parameters from the OSC contract with their group and priority.
2. Make one tab per group. A group is one TouchDesigner parameter page, in TouchDesigner order.
3. Sort each tab: `live` first, then `tune`.
4. Choose controls with `02-choosing-controls.md`.
5. Lay out the primary form factor and split what does not fit.
6. Lay out the other form factor with the same tabs and the same controls.

## Where each priority goes

| Priority | Place |
| --- | --- |
| `live` | First screen of its tab |
| `tune` | After `live`, in the same tab |
| `setup` | Installation › Setup. Never on the pult |
| `hidden` | Nowhere |
| Any `/system/*` address | The standard System screen. Never on the pult |

- Do not invent your own grouping. If the TouchDesigner pages make poor tabs, tell the designer. The fix belongs in TouchDesigner.
- Do not mix parts of different groups in one tab. Small whole groups may share a tab.
- Split a group only when it alone is bigger than one screen.

## Fitting a screen

- When controls do not fit, add a screen named `<Tab> 1`, `<Tab> 2`. Use a `Tab Bar` of `Screen Tab` on tablet and `Page Dots` on phone.
- Do not add vertical scrolling, shrink controls or reduce gaps.
- Keep related controls together. Do not split a pattern such as `Fader Bank` across screens.

| | Phone | Tablet |
| --- | --- | --- |
| Side padding | 16 | 20 |
| Top and bottom padding | 12 | 10 |
| Gap between controls | 18 | 16 |
| Free space | Stays at the bottom | Goes to the last item of each column |

Fixed heights in pt: horizontal `Fader` 82; `Knob` 186, compact 138; `Segmented` 78 with a label, 56 without; `Pad`, `Toggle` and `Hold to Confirm` 88, compact pad 64.

How many of one control fit a screen:

| Control | Phone | Tablet |
| --- | --- | --- |
| Horizontal fader | 5 | 18 |
| Knob | 4 | 12 |
| Regular pad | 10 | 30 |
| Segmented | 6 | 18 |
| XY pad, colour picker or list | 1 | 3 |

These are limits, not targets.

## Panels

- Prefer the ready patterns: `Fader Bank`, `Knob Group`, `Knob Row`, `Layer Toggles`, `Scene Bar`, `Show Actions`, `Camera Control`, `Mix`.
- Use a bare `Console Panel` only when no pattern fits. Put controls in its `Controls` slot.
- Set `showTitle` off by default. Turn it on only when the panel's purpose is unclear without it.
- Never put a panel inside a panel.
- Keep the layout dense and aligned to the 12-column grid. On tablet leave no empty holes between panels.

## Phone and tablet

- Use the same control ids, labels and tabs on both.
- Do not scale the tablet layout down to a phone. Lay it out again.
- On a phone lobby pult, keep one idea per screen.
