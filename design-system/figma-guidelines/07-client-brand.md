# Client brand

A client changes the colour, font, logo and loading image. The hardware stays ours.

| Client can change | Client cannot change |
| --- | --- |
| Primary and accent colours | Status colours |
| Logo and loading image | Depth and glow rules |
| Sans-serif font | JetBrains Mono for values |
| Neutrals, in the config | Component shapes and sizes |
| Dark or light mode | Icon set |

## Add a brand

1. Add a mode to the `Brand` collection named after the client.
2. Set `brand/primary`, `on-primary`, `primary-pressed`, `primary-subtle`, `accent`, `on-accent` and `primary-signal-light`.
3. Set that mode on the sections of the client page.
4. Check the pult in Dark and Light.

Do not override colours on instances, and do not edit the `Otakoyi` mode for a client.

## Contrast

| Pair | Minimum |
| --- | --- |
| Primary on the background | 3:1 |
| Text on primary | 4.5:1 |
| `primary-signal-light` on the light background | 3:1 |

- If the brand colour fails, propose the nearest shade that passes and show both to the designer. Do not change it silently.
- If the brand colour is close to a status colour such as red or amber, tell the designer. Lit values could look like warnings.

## Logo

- Use `Client Logo` over `Backdrop` on the loading screen, at most 240 × 96 pt.
- Never redraw or recolour a client's logo. If the file is missing, leave the sample and say so.
