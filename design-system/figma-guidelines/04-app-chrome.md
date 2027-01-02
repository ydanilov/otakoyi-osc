# App chrome

Everything around the controls is plain iOS and follows the current Apple Human Interface Guidelines. Use system parts from the `iOS 27 · System` page with our content inside. Do not restyle system containers.

## Pult header

- Use `Pult Header`. It holds the Settings button (leading), the connection state and the Installation button (trailing). Add nothing else.
- Use `Mode=Control` on pult pages, `Mode=View` when another device is in control and `Mode=Studio` for a studio session.
- Show "View only" with "Take control" in the header of every pult screen while the device is not in control. Never hide it in a sheet.

## Where things open

| Surface | iPhone | iPad |
| --- | --- | --- |
| Settings | System sheet, large detent | Floating drawer from the left, 400 pt, dimmed pult |
| Installation | System sheet, large detent | Inspector on the trailing side, 390 pt, no dimming |
| Dialog | Sheet, medium detent | Form sheet |

- **Settings** belongs to the app: pairing, haptics, developer options, help.
- **Installation** belongs to the installation: status, pult switcher, quick actions, modes, System, Setup, activity.
- Use the ready `System Screen` and `Setup Screen` patterns. Do not redraw them for a client.
- Sheets, the drawer and the inspector may scroll. The pult may not.
- Treat edge swipes as shortcuts. Always show a visible button too.

## Dialogs and menus

- Put a round Close × on the leading side and one prominent action on the trailing side. In the iPad inspector, Close × is at the top right.
- Do not draw custom grabbers, blurred scrims or a text "Close" button. Show one sheet at a time.
- Long press opens the system context menu with a preview. Put the destructive item last, in red.
- Use a pull-down menu for three or more commands and `Select` for one value out of many.

## Not in this product

- Client login. Clients pair by scanning a QR code.
- An appearance switch or a theme editor. The studio ships the theme.
- Pult editing in the app.
- A debug overlay on top of the pult. Debug is a page inside Installation.
- A logo or text on the system launch screen. The client logo appears on the loading screen after launch.
