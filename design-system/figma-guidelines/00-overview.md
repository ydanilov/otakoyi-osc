# Otakoyi Control: overview

Read this file first. It says what the library is for, which rules always apply, and which file to open next.

## What you are designing

Otakoyi Control is a remote control ("pult") for interactive light and video installations. An operator holds a phone or tablet in a dark venue and looks at the wall, not at the screen. The pult must feel like **a piece of studio hardware that happens to be on glass**: every control has weight and a place, light shows state, and nothing moves unless a hand moves it.

The Figma page is not a picture of the product. An exporter reads component names, variants, layer names, text properties and annotations, and writes the config that the app runs. A wrong variant or layer name becomes a wrong control in a live show.

## Two kinds of pult

| | Lobby or permanent installation | Live event |
| --- | --- | --- |
| Primary device | Phone, portrait, 402 × 874 | Tablet, landscape, 1210 × 834 |
| Character | Few controls: scenes, modes, safe actions | Dense console: faders, knobs, groups |
| Reader | Client staff, no technical words | VJ or operator, technical words are fine |

Always design both form factors. Design the primary one first.

## Rules that always apply

1. Build client pages only from instances of this library. Never detach an instance and never draw a one-off control.
2. If a component is missing, stop and ask the designer to approve a new library component. Do not improvise a replacement.
3. A pult screen never scrolls vertically. What does not fit goes to the next screen, swiped horizontally.
4. Never shrink a control below its library size to make it fit.
5. Use variables for every colour. Never type a hex value.
6. Use status colours only for status and the brand colour only for "on" and "how much".
7. Use one on/off switch everywhere: `Menu Switch`.
8. Pick colour with the square picker. Never use a round wheel.
9. Never invent an OSC address, range or option. Take them from the installation's OSC contract or ask.
10. Do not rename library components or variants. Their names are an API.

## Which file to open

| Task | File |
| --- | --- |
| Colour, depth, type, spacing | `01-foundations.md` |
| Picking a control for a parameter | `02-choosing-controls.md` |
| Arranging a pult page, tabs, screens | `03-pult-layout.md` |
| Header, settings, sheets, menus, dialogs | `04-app-chrome.md` |
| Labels and wording | `05-copy.md` |
| Page, frame and layer names, OSC annotations | `06-export-contract.md` |
| Client colours and logo | `07-client-brand.md` |
| Final check before you say it is done | `08-review-checklist.md` |

If these files conflict with a note on the canvas or a component description, follow these files and tell the designer about the conflict.
