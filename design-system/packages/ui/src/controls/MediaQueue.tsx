import {
  dragShift,
  dragTargetIndex,
  formatDuration,
  moveUpNext,
  queueView,
  showState,
  type QueueItem,
} from "@osc/controls";
import * as React from "react";
import { Image, ScrollView, View } from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { IconButton } from "../chrome/Button";
import { Text } from "../components/ui/text";
import { Surface } from "../ds/depth";
import { Glyph } from "../ds/Glyph";
import { DotsSixVerticalIcon, PauseIcon } from "../ds/icons";
import { useControlServices } from "../platform/services";
import { useTheme } from "../theme/ThemeProvider";
import { ControlFrame } from "./ControlFrame";
import type { ControlProps } from "./types";

/** Figma Item: 44 pt rows. */
const ROW = 44;

/**
 * Media queue (Figma `Media Queue` 356:985): what plays now with its progress and pause, and what
 * is up next, reordered by the grip. The queue lives in the installation; the pult shows what it
 * reports and sends the new order or the pause. Long queues scroll inside the list.
 */
export function MediaQueue({ control: c, value, onChange, disabled }: ControlProps<"mediaQueue">) {
  const t = useTheme();
  const { asset } = useControlServices();
  const s = showState(c, value);
  const { now, upNext, place } = queueView(s);
  const source = now?.image ? asset(now.image) : null;
  const progress = now?.seconds ? Math.min(1, s.position / now.seconds) : 0;
  const from = useSharedValue(-1);
  const dy = useSharedValue(0);
  const [dragging, setDragging] = React.useState(false);
  const move = (a: number, b: number) => onChange({ patch: { order: moveUpNext(s, a, b) } });

  return (
    <ControlFrame label={c.label} value={place || undefined} disabled={disabled} className="gap-3">
      <View className="flex-1 gap-3">
        <View
          className="bg-secondary h-[78px] justify-between px-3.5 py-3"
          style={{ borderRadius: t.size.padRadius }}
        >
          <View className="flex-row items-center gap-3">
            <Surface
              depth="inset"
              radius="sm"
              className="overflow-hidden"
              style={{ width: 56, height: 40 }}
            >
              {source && (
                <Image source={source} resizeMode="cover" style={{ width: 56, height: 40 }} />
              )}
            </Surface>
            <View className="min-w-0 flex-1">
              <Text
                className="text-foreground text-xs font-medium uppercase tracking-overline"
                numberOfLines={1}
              >
                {now?.title ?? "Nothing is playing"}
              </Text>
              {now && (
                <Text className="text-muted-foreground font-mono text-sm" numberOfLines={1}>
                  {`${formatDuration(s.position)} / ${formatDuration(now.seconds)}${s.paused ? " · paused" : ""}`}
                </Text>
              )}
            </View>
            {/* One icon for both states: lit while paused. */}
            <IconButton
              icon={PauseIcon}
              label={s.paused ? "Resume" : "Pause"}
              active={s.paused}
              tone="foreground"
              size={40}
              disabled={disabled || !now}
              onPress={() => onChange({ patch: { paused: !s.paused } })}
            />
          </View>
          <View
            className="bg-control-track h-1 overflow-hidden rounded-full"
            accessible
            accessibilityRole="progressbar"
            accessibilityLabel="Progress"
            accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }}
          >
            <View
              className="bg-control-fill h-1 rounded-full"
              style={{ width: `${progress * 100}%` }}
            />
          </View>
        </View>
        <Surface depth="inset" radius="md" className="min-h-0 flex-1 overflow-hidden px-3">
          {upNext.length ? (
            <ScrollView
              scrollEnabled={!dragging}
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 6 }}
            >
              {upNext.map((item, i) => (
                <QueueRow
                  key={item.id}
                  item={item}
                  index={i}
                  count={upNext.length}
                  from={from}
                  dy={dy}
                  disabled={!!disabled}
                  onDragging={setDragging}
                  onMove={move}
                />
              ))}
            </ScrollView>
          ) : (
            <View className="flex-1 items-center justify-center">
              <Text className="text-muted-foreground text-sm">Nothing up next</Text>
            </View>
          )}
        </Surface>
      </View>
    </ControlFrame>
  );
}

function QueueRow({
  item,
  index,
  count,
  from,
  dy,
  disabled,
  onDragging,
  onMove,
}: {
  item: QueueItem;
  index: number;
  count: number;
  from: SharedValue<number>;
  dy: SharedValue<number>;
  disabled: boolean;
  onDragging: (on: boolean) => void;
  onMove: (from: number, to: number) => void;
}) {
  const style = useAnimatedStyle(() => {
    const f = from.value;
    if (f < 0) return { transform: [{ translateY: 0 }], zIndex: 0, opacity: 1 };
    if (f === index) return { transform: [{ translateY: dy.value }], zIndex: 10, opacity: 0.9 };
    const to = dragTargetIndex(f, dy.value, ROW, count);
    return {
      transform: [{ translateY: withTiming(dragShift(index, f, to) * ROW, { duration: 150 }) }],
      zIndex: 0,
      opacity: 1,
    };
  });
  const pan = usePanGesture({
    enabled: !disabled && count > 1,
    minDistance: 2,
    onActivate: () => {
      "worklet";
      from.value = index;
      dy.value = 0;
      scheduleOnRN(onDragging, true);
    },
    onUpdate: (e) => {
      "worklet";
      dy.value = e.translationY;
    },
    onFinalize: () => {
      "worklet";
      if (from.value !== index) return;
      const to = dragTargetIndex(index, dy.value, ROW, count);
      from.value = -1;
      dy.value = 0;
      scheduleOnRN(onDragging, false);
      if (to !== index) scheduleOnRN(onMove, index, to);
    },
  });
  return (
    <Animated.View style={[{ height: ROW }, style]}>
      <View
        className="flex-1 flex-row items-center gap-2.5"
        accessible
        accessibilityLabel={`${index + 1}. ${item.title}, ${formatDuration(item.seconds)}`}
        accessibilityActions={
          disabled
            ? undefined
            : [
                { name: "moveUp", label: "Move up" },
                { name: "moveDown", label: "Move down" },
              ]
        }
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === "moveUp" && index > 0) onMove(index, index - 1);
          if (e.nativeEvent.actionName === "moveDown" && index < count - 1)
            onMove(index, index + 1);
        }}
      >
        <GestureDetector gesture={pan}>
          <View
            testID={`queue-grip-${index}`}
            className="h-11 w-8 items-start justify-center"
            // Web: show the grab cursor; native ignores it.
            style={{ cursor: disabled ? "auto" : "grab" } as object}
          >
            <Glyph icon={DotsSixVerticalIcon} tone="muted" size={24} />
          </View>
        </GestureDetector>
        <Text className="text-foreground min-w-0 flex-1 text-sm" numberOfLines={1}>
          {item.title}
        </Text>
        <Text className="text-muted-foreground font-mono text-sm">
          {formatDuration(item.seconds)}
        </Text>
      </View>
    </Animated.View>
  );
}
