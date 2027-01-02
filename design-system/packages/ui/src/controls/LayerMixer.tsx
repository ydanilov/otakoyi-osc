import {
  createThrottle,
  relativeDrag,
  showState,
  startDrag,
  type DragState,
} from "@osc/controls";
import type { ControlOf } from "@osc/schema";
import * as React from "react";
import { Pressable, View } from "react-native";
import {
  GestureDetector,
  usePanGesture,
  useSimultaneousGestures,
  useTapGesture,
} from "react-native-gesture-handler";
import Animated, { useAnimatedStyle, useSharedValue } from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { Text } from "../components/ui/text";
import { CONTINUOUS, Surface, useDepthStyle } from "../ds/depth";
import { onStatus } from "../ds/Glyph";
import { useTheme } from "../theme/ThemeProvider";
import { ControlFrame } from "./ControlFrame";
import type { ControlProps } from "./types";
import { useHeldValue } from "./useHeldValue";
import { useLayout } from "./useLayout";

/** Figma strip: a 14 pt track with a 30 × 14 thumb; 40 × 28 Mute and Solo keys. */
const TRACK = 14;
const THUMB_W = 30;
const THUMB_H = 14;
const KEY_W = 40;
const KEY_H = 28;
/** Px the finger travels before the fader moves, so a tap changes nothing. */
const SLOP = 4;
const FINE = 0.2;

type Layer = ControlOf<"layerMixer">["layers"][number];
type Change = { level?: number; mute?: boolean; solo?: boolean };

/**
 * Layer mixer (Figma `Fader Bank Compact` 356:1016): narrow faders with Mute and Solo for two to
 * eight layers. Faders are relative like every fader (a touch changes nothing, two fingers are
 * fine, double-tap resets). Muting greys the fill and keeps the level; what Solo does to the other
 * layers happens in the installation.
 */
export function LayerMixer({ control: c, value, onChange, disabled }: ControlProps<"layerMixer">) {
  const s = showState(c, value);
  return (
    <ControlFrame label={c.label} disabled={disabled} className="gap-3">
      <View className="flex-1 flex-row gap-2">
        {c.layers.map((l) => (
          <Strip
            key={l.id}
            layer={l}
            level={s.levels[l.id] ?? l.default}
            muted={s.muted.includes(l.id)}
            solo={s.solo.includes(l.id)}
            hz={c.throttleHz}
            disabled={!!disabled}
            onChange={(p) => onChange({ patch: { layer: l.id, ...p } })}
          />
        ))}
      </View>
    </ControlFrame>
  );
}

function Strip({
  layer,
  level,
  muted,
  solo,
  hz,
  disabled,
  onChange,
}: {
  layer: Layer;
  level: number;
  muted: boolean;
  solo: boolean;
  hz: number;
  disabled: boolean;
  onChange: (p: Change) => void;
}) {
  const t = useTheme();
  const { size, onLayout } = useLayout();
  const pos = useSharedValue(level);
  const dragging = useSharedValue(false);
  const drag = useSharedValue<DragState>(startDrag(0, 1));
  const [shown, hold, release] = useHeldValue(level);
  const thumbShadow = useDepthStyle("raisedSm");

  React.useEffect(() => {
    if (!dragging.value) pos.value = level;
  }, [level, pos, dragging]);

  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;
  const throttle = React.useMemo(
    () => createThrottle<number>(hz, (v) => onChangeRef.current({ level: v })),
    [hz],
  );
  React.useEffect(() => () => throttle.cancel(), [throttle]);
  const report = React.useCallback(
    (v: number, final: boolean) => {
      throttle.push(v);
      if (!final) return hold(v);
      throttle.flush();
      release();
    },
    [throttle, hold, release],
  );
  const set = React.useCallback(
    (v: number) => {
      pos.value = v;
      throttle.cancel();
      release();
      onChangeRef.current({ level: v });
    },
    [pos, throttle, release],
  );

  const h = size.height;
  const travel = Math.max(1, h - THUMB_H);
  const pan = usePanGesture({
    enabled: !disabled,
    minDistance: SLOP,
    shouldCancelWhenOutside: false,
    onActivate: (e) => {
      "worklet";
      dragging.value = true;
      drag.value = startDrag(pos.value, e.numberOfPointers);
    },
    onUpdate: (e) => {
      "worklet";
      const r = relativeDrag(
        drag.value,
        pos.value,
        -e.translationY,
        e.numberOfPointers,
        travel,
        FINE,
      );
      drag.value = r.state;
      pos.value = r.pos;
      scheduleOnRN(report, r.pos, false);
    },
    onFinalize: () => {
      "worklet";
      if (!dragging.value) return;
      dragging.value = false;
      scheduleOnRN(report, pos.value, true);
    },
  });
  const doubleTap = useTapGesture({
    enabled: !disabled,
    numberOfTaps: 2,
    onActivate: () => {
      "worklet";
      scheduleOnRN(set, layer.default);
    },
  });
  const gesture = useSimultaneousGestures(pan, doubleTap);
  const thumb = useAnimatedStyle(() => ({
    transform: [{ translateY: (1 - pos.value) * travel }],
  }));
  const fill = useAnimatedStyle(() => ({ height: pos.value * travel + THUMB_H / 2 }));

  return (
    <View className="min-w-0 flex-1 items-center gap-2">
      <Text
        className="text-muted-foreground text-sm font-semibold leading-[18px]"
        numberOfLines={1}
      >
        {layer.label}
      </Text>
      <GestureDetector gesture={gesture}>
        <View
          className="w-full flex-1 items-center"
          onLayout={onLayout}
          testID={`layer-${layer.id}`}
          accessible
          accessibilityRole="adjustable"
          accessibilityLabel={`${layer.label} level`}
          accessibilityValue={{ text: `${Math.round(shown * 100)}%${muted ? ", muted" : ""}` }}
          accessibilityState={{ disabled }}
          aria-disabled={disabled}
          accessibilityHint="Drag to adjust. Two fingers for fine control. Double-tap to reset."
          accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
          onAccessibilityAction={(e) => {
            if (disabled) return;
            const d = e.nativeEvent.actionName === "increment" ? 0.05 : -0.05;
            set(Math.round(Math.min(1, Math.max(0, level + d)) * 100) / 100);
          }}
        >
          <Surface
            depth="inset"
            radius="full"
            className="h-full justify-end overflow-hidden"
            style={{ width: TRACK }}
          >
            <Animated.View
              style={[
                {
                  width: TRACK,
                  borderRadius: TRACK / 2,
                  backgroundColor: muted ? t.control.tick : t.control.fill,
                },
                fill,
              ]}
            />
          </Surface>
          {h > 0 && (
            <Animated.View
              style={[
                CONTINUOUS,
                {
                  position: "absolute",
                  top: 0,
                  width: THUMB_W,
                  height: THUMB_H,
                  borderRadius: 5,
                  backgroundColor: t.control.thumb,
                },
                thumbShadow,
                thumb,
              ]}
            />
          )}
        </View>
      </GestureDetector>
      <Key
        letter="M"
        label={`Mute ${layer.label}`}
        on={muted}
        color={t.status.warning}
        disabled={disabled}
        onPress={() => onChange({ mute: !muted })}
      />
      <Key
        letter="S"
        label={`Solo ${layer.label}`}
        on={solo}
        color={t.color.primary}
        disabled={disabled}
        onPress={() => onChange({ solo: !solo })}
      />
    </View>
  );
}

function Key({
  letter,
  label,
  on,
  color,
  disabled,
  onPress,
}: {
  letter: string;
  label: string;
  on: boolean;
  color: string;
  disabled: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const shadow = useDepthStyle(disabled ? "flat" : "raisedSm");
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityLabel={label}
      aria-checked={on}
      aria-disabled={disabled}
      // 28 pt tall in Figma: the gaps around the keys belong to them.
      hitSlop={{ top: 4, bottom: 4, left: 6, right: 6 }}
      className="w-full items-center justify-center rounded-sm"
      style={[
        CONTINUOUS,
        {
          maxWidth: KEY_W,
          height: KEY_H,
          backgroundColor: on ? color : t.color.surfaceRaised,
        },
        shadow,
      ]}
    >
      <Text
        className="font-mono text-sm"
        style={{ color: on ? onStatus(t, color) : t.color.textMuted }}
      >
        {letter}
      </Text>
    </Pressable>
  );
}
