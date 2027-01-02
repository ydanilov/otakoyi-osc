import { addTap, nudgeBpm, showState, TAP_RESET_MS, tapBpm, TAPS_TO_SET } from "@osc/controls";
import * as React from "react";
import { View } from "react-native";
import { Text } from "../components/ui/text";
import { Surface, useDepthStyle } from "../ds/depth";
import { useTheme } from "../theme/ThemeProvider";
import { ControlFrame } from "./ControlFrame";
import { Pad, PadLabel } from "./discrete";
import type { ControlProps } from "./types";

function Dot({ on }: { on: boolean }) {
  const t = useTheme();
  const glow = useDepthStyle("flat", on ? "signal" : false);
  return (
    <View
      testID={on ? "beat-on" : "beat-off"}
      style={[
        { width: 12, height: 12, borderRadius: 6 },
        { backgroundColor: on ? t.control.fill : t.control.tick },
        on ? glow : undefined,
      ]}
    />
  );
}

/**
 * Tap tempo (Figma `Tap Tempo` 355:910): four taps set the BPM, − / + nudge it. The dots follow
 * the installation's beat clock (`<address>/beat`); while a new tempo is being tapped they count
 * the taps instead. SYNC shows that the installation takes the tempo from the music.
 */
export function TapTempo({ control: c, value, onChange, disabled }: ControlProps<"tapTempo">) {
  const s = showState(c, value);
  const taps = React.useRef<number[]>([]);
  const [count, setCount] = React.useState(0);
  const timer = React.useRef<ReturnType<typeof setTimeout>>(undefined);
  React.useEffect(() => () => clearTimeout(timer.current), []);

  const tap = () => {
    taps.current = addTap(taps.current, Date.now());
    const bpm = tapBpm(taps.current, c);
    setCount(bpm === null ? taps.current.length : 0);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCount(0), TAP_RESET_MS);
    if (bpm !== null) onChange({ patch: { bpm } });
  };
  const nudge = (steps: number) => {
    const bpm = nudgeBpm(s.bpm, steps, c);
    if (bpm !== s.bpm) onChange({ patch: { bpm } });
  };
  const dots = count ? TAPS_TO_SET : c.beats;
  return (
    <ControlFrame
      label={c.label}
      value={count ? `TAP ${count} / ${TAPS_TO_SET}` : s.sync ? "SYNC" : undefined}
      disabled={disabled}
      className="gap-3"
    >
      <View className="flex-1 gap-3">
        <Surface
          depth="inset"
          radius="md"
          className="h-[124px] flex-row items-center justify-between px-4"
        >
          <View
            className="shrink flex-row items-baseline gap-2"
            accessible
            accessibilityLiveRegion="polite"
            accessibilityLabel={`${s.bpm.toFixed(1)} beats per minute${s.sync ? ", from the music" : ""}`}
          >
            <Text
              className="text-foreground text-[40px] font-bold leading-[46px]"
              numberOfLines={1}
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {s.bpm.toFixed(1)}
            </Text>
            <Text className="text-muted-foreground text-sm font-semibold">BPM</Text>
          </View>
          <View className="flex-row gap-2" aria-hidden>
            {Array.from({ length: dots }, (_, i) => (
              <Dot key={i} on={count ? i < count : i + 1 === s.beat} />
            ))}
          </View>
        </Surface>
        <View className="min-h-touch flex-1 flex-row gap-3" style={{ maxHeight: 88 }}>
          <View className="flex-[2]">
            <Pad
              disabled={disabled}
              onPress={() => nudge(-1)}
              accessibilityRole="button"
              accessibilityLabel={`Slower by ${c.step}`}
            >
              <PadLabel>−</PadLabel>
            </Pad>
          </View>
          <View className="flex-[3]">
            {/* On touch down: a tap is counted when the finger lands, not when it lifts. */}
            <Pad
              disabled={disabled}
              onPressIn={tap}
              accessibilityRole="button"
              accessibilityLabel="Tap the tempo"
              accessibilityHint="Tap four times on the beat"
            >
              <PadLabel>TAP</PadLabel>
            </Pad>
          </View>
          <View className="flex-[2]">
            <Pad
              disabled={disabled}
              onPress={() => nudge(1)}
              accessibilityRole="button"
              accessibilityLabel={`Faster by ${c.step}`}
            >
              <PadLabel>+</PadLabel>
            </Pad>
          </View>
        </View>
      </View>
    </ControlFrame>
  );
}
