import { formatDb, levelDb, showState } from "@osc/controls";
import { Control, type ControlOf } from "@osc/schema";
import * as React from "react";
import { View } from "react-native";
import { ControlFrame } from "./ControlFrame";
import { Knob } from "./Knob";
import { Meter, usePeak } from "./Meter";
import type { ControlProps } from "./types";

/**
 * Audio gain (Figma `Audio Gain` 355:934): the input level with peak hold next to a gain knob, to
 * set up audio-reactive visuals in the room. The level comes from the installation
 * (`<address>/level`, 0–1 like any meter); the header shows its held peak in dB.
 */
export function AudioGain({ control: c, value, onChange, disabled }: ControlProps<"audioGain">) {
  const s = showState(c, value);
  const peak = usePeak(s.level ?? 0);
  const meter = React.useMemo(
    () =>
      Control.parse({
        id: `${c.id}-level`,
        type: "meter",
        feedback: `${c.address}/level`,
        label: "Input level",
      }) as ControlOf<"meter">,
    [c.id, c.address],
  );
  const knob = React.useMemo(
    () =>
      Control.parse({
        id: `${c.id}-gain`,
        type: "knob",
        address: `${c.address}/gain`,
        label: "Gain",
        unit: "dB",
        min: c.min,
        max: c.max,
        step: c.step,
        default: c.default,
      }) as ControlOf<"knob">,
    [c.id, c.address, c.min, c.max, c.step, c.default],
  );
  return (
    <ControlFrame
      label={c.label}
      value={s.level === null ? "—" : formatDb(levelDb(peak))}
      valueMuted={s.level === null}
      disabled={disabled}
      className="gap-3"
    >
      <View className="flex-1 flex-row items-center gap-4">
        <View style={{ width: 100, alignSelf: "stretch" }}>
          <Meter control={meter} value={s.level ?? 0} onChange={() => {}} bare />
        </View>
        <View className="flex-1" style={{ height: "100%", maxHeight: 226 }}>
          <Knob
            control={knob}
            value={s.gain}
            onChange={(v) => !disabled && typeof v === "number" && onChange({ patch: { gain: v } })}
          />
        </View>
        {disabled && <View className="absolute inset-0" />}
      </View>
    </ControlFrame>
  );
}
