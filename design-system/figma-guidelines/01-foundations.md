# Foundations

## Colour

Bind every fill, stroke and effect colour to a variable from the `Theme` collection. `Base` holds hidden primitives and `Brand` holds client colours: do not bind layers to either directly.

| Purpose | Variable |
| --- | --- |
| Screen background | `color/background` |
| Cards and panels | `color/surface`, `color/surface-raised` |
| Main and secondary text | `color/text`, `color/text-muted` |
| Lit value: fader fill, knob arc | `control/fill` |
| Lit line or LED | `control/signal` |
| Bed under a control | `control/track`, `control/track-border` |
| Primary button and its text | `color/primary`, `color/on-primary` |
| Connection and system state | `status/online`, `status/warning`, `status/critical`, `status/offline`, `status/studio` |

- Light one colour only: the brand primary. It means "this is on" or "this is how much".
- Do not use the brand colour for warnings, errors or connection state.
- Do not use status colours as decoration. They look the same for every client.
- Use `control/signal`, not `color/primary`, for thin lines and LEDs. It darkens in light mode to stay visible.
- Design in Dark mode first, then check Light.

## Depth

Depth says what a thing is, not how important it is.

| Level | Effect style | Use for |
| --- | --- | --- |
| Raised | `Neu/Raised`, `Neu/Raised SM` | Things you can touch; top-level cards and panels |
| Inset | `Neu/Inset`, `Neu/Pressed` | Active or pressed state; the bed under a control |
| Flat | none | Information inside a card: chips, stat tiles, labels |
| Glow | `Glow/*`, `Glow/* Active` | Lit values; `Active` only while touched |

- Use one level of nesting. A raised panel holds flat information and inset beds, never another raised panel.
- Never add glow to a resting button, a border or a title.
- Never rely on depth alone to show state. Add colour, an icon or a word.

## Type

| Style | Use for |
| --- | --- |
| `Heading/XL`, `Heading/LG` | Sheet and screen titles |
| `Body/MD`, `Body/SM` | Text and list rows |
| `Label/SM` | Section and panel titles |
| `Control/Label` | Labels on controls |
| `Control/Value`, `Control/Readout LG` | Values |

- Use Inter for words and JetBrains Mono for values, addresses and logs.
- Do not create new text sizes.

## Spacing, radius, touch

- Bind gaps and padding to `space/*`. Pult gaps are fixed: see `03-pult-layout.md`.
- Radii: `radius/sm` 8, `radius/md` 12, `radius/lg` 22, `radius/xl` 28. Tab bars and segmented controls are capsules.
- Make nested corners concentric: inner radius = outer radius − inset.
- Keep every hit target at 44 pt or more (`touch/min`).

## Icons and motion

- Use only `Icon/<name>` components (Phosphor Regular). Do not mix in other icon sets.
- Do not animate controls decoratively. System sheets and menus use the system's motion.
