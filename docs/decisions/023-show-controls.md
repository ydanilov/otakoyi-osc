# 023 — Show controls and the camera feed

**Status:** Accepted

## Context

The Figma library had eight controls the app could not run: Camera, Cue List, Tap Tempo, Audio Gain,
Crossfader, Media Queue, Fader Bank Compact and Schedule. Unlike a fader, each has several parts
(a layer's level, mute and solo; a queue's items and position), and some parts belong to the
installation. Sending the whole state on every touch would let a phone with an old copy overwrite
what the installation changed meanwhile.

## Decision

- **One control, several addresses** under its own: `<address>/<part>`. The list of parts is
  `SHOW_ADDRESSES` in `@osc/schema`; the store, the exporter and the Debug page read it.
- **A device sends a patch**, `{ patch: { layer: "3", mute: true } }`. The bridge validates it
  (`coerceShow`), merges it into the state it holds and sends OSC for that part only. Whole states
  are refused from devices and are never sent as OSC, so a resync cannot fire a cue.
- **Cues go out by value**, never as "next", so a repeated message cannot run a show ahead.
- **Queue and schedule live in the installation.** They go on without a pult. The config's `items`
  and `slots` are only what the pult shows until the installation reports its own. By default only
  the studio may jump in a schedule (`jump: "studio"`, checked by the bridge).
- **Camera.** OSC carries only on / off, which camera and the torch. Pictures are JPEG frames posted
  to the bridge (`POST /api/camera`, PIN and lease required), which serves them to the installation
  on the same computer only: `/camera/<pult>/<control>.mjpg` (stream) and `.jpg` (latest frame).
  The bridge keeps the newest frame in memory, writes nothing to disk, and switches the camera off
  after 5 s without a frame.
- One frame is on its way at a time (`createFramePump`): a slow network lowers the frame rate
  instead of adding delay.

Considered for the picture: **WebRTC** (smoother, lower delay). It needs signalling, a native module
in the app and a WebRTC receiver in every installation. The `CameraInput` / `CameraFeed` interfaces
leave room for it.

## Consequences

- No schema bump: older apps show these types as "Update the app".
- The web pult needs HTTPS or localhost for the camera, like the microphone. A pult opened over
  `http://` on the local network shows that the camera is not available.
- The iOS / Android app takes stills in a loop, because expo-camera gives JavaScript no video
  frames. The frame rate and the torch have not been measured on a device yet.
- TouchDesigner has to open the `.mjpg` address (a Web Render TOP shows it); this has not been tried
  in TouchDesigner yet.
