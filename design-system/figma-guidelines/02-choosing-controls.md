# Choosing controls

Start from the parameter, not from the look. Find its type in the table, then check the notes.

| Parameter | Use | Do not use |
| --- | --- | --- |
| Continuous level | `Fader`, `Mode=Absolute` | `Knob` for the main parameter of a lobby pult |
| Secondary level in a dense console | `Knob`, `Mode=Absolute` | |
| Endless nudge that sends changes | `Fader` or `Knob`, `Mode=Relative` | Any level that has a position |
| Mix between two sources | `Fader`, `Mode=Crossfade`, or the `Mix` pattern | |
| On/off setting | `Menu Switch`, usually in a `List Row` with `Trailing=Switch` | A larger or restyled switch |
| On/off that needs a big target | `Toggle` | |
| Several independent layers | `Layer Toggles`, or a `Button Group` of `Group Button` | `Segmented` |
| One of 2–5 modes | `Segmented` | `Button Group` |
| One of many named scenes | `Scene List`; `Scene Bar` for a few | `Segmented` with more than 5 options |
| Momentary trigger | `Pad` | `Button` (it is for sheets and dialogs) |
| Action the audience will notice | `Hold to Confirm` | `Pad` or `Button` |
| Position on two axes that stays | `XY Pad` | `Thumbstick` |
| Direction that springs back | `Thumbstick` | `XY Pad` without spring back |
| Colour | `Color Picker`, `Style=Square` | `Style=Knobs`; any wheel |
| Device tilt | `Gyroscope` | |
| Sound level from the device | `Mic` | |
| Read-only level or text | `Meter`, `Label` | A disabled fader |
| Text prompt | `Prompt Presets`, with `Prompt Mix` to blend two | |
| Client picture | `Image Upload` | |

## Fader modes: the most expensive mistake

"Relative" has two meanings. Do not confuse them.

- **`Mode=Absolute` is the default for live parameters.** The fader has a position and sends a value. It is already safe: touching it changes nothing, and dragging moves the value 1:1.
- **`Mode=Relative` is an endless jog wheel.** It sends only the *change* since the last message. It has no position, ignores feedback and has no reset. Use it only when the installation expects changes, such as a zoom nudge.
- To make a fader jump to the finger, keep `Mode=Absolute` and write `response=absolute` in the OSC annotation. Do this only for non-critical levels.

DO: brightness → `Mode=Absolute`.
DON'T: brightness → `Mode=Relative` "because relative is safer". It would send changes instead of a level.

## Dangerous actions

- Put blackout, restart and anything a live audience would notice behind `Hold to Confirm`. Do not add an "Are you sure?" dialog.
- For actions that can be undone, act at once and show a `Toast` with Undo.

## Controls for shows and permanent installations

| Need | Use | Annotate |
| --- | --- | --- |
| Fire cues in a fixed order | `Cue List` | List the cues: `**/cues/go** "Q1 · Doors" \| "Q2 · Intro"` |
| Set the tempo by hand | `Tap Tempo` | `**/tempo/{bpm,beat,sync}**` |
| Set the input gain on site | `Audio Gain` | `**/audio/gain** float -24–24` |
| Mix two scenes with pictures of both | `Crossfader` | `**/mix** float 0–1` |
| Reorder a playlist | `Media Queue` | `**/queue/{paused,order}**` |
| Mix 5–8 layers, or 4 in a tight space | `Fader Bank Compact` | `**/layer/{1–6}/level** float 0–1` |
| Show what runs when | `Schedule` | `**/schedule/active** · quiet=22:00` |
| Put the phone's camera on the wall | `Camera` | `**/camera/{on,facing,torch}**` |

- Use `Cue List`, `Tap Tempo`, `Audio Gain` and `Fader Bank Compact` on live consoles, not on lobby pults.
- Use `Fader Bank` for up to four layers when there is room. Its faders are easier to hit.
- Use `Crossfader` when the installation can send pictures of its scenes. Without pictures use `Fader` with `Mode=Crossfade`.
- Do not confuse `Camera` (sends the phone's picture) with `Camera Control` (moves a camera in the scene).
- Items in `Media Queue` are samples: the installation reports the real ones.
- Clients can only look at a `Schedule`. Add `jump=control` only when the client may change what is on.

## Not exported from a pult page

`Stepper`, `Stepper Group`, `Value Input` and `Select` work in app sheets but do not become controls. On the pult use a `Fader`, `Segmented` or `Scene List` instead.

`Master Bar` and `Quick Action` are drawn by the app. Placing one does not create a control.
