import {
  minutesOf,
  showState,
  slotAt,
  sortedSlots,
  timelineBlocks,
  type ScheduleSlot,
} from "@osc/controls";
import * as React from "react";
import { Pressable, ScrollView, View } from "react-native";
import { Text } from "../components/ui/text";
import { Surface } from "../ds/depth";
import { useTheme } from "../theme/ThemeProvider";
import { ControlFrame } from "./ControlFrame";
import { Led } from "./discrete";
import type { ControlProps } from "./types";

const HOURS = ["00", "06", "12", "18", "24"];

/** This device's clock as `HH:MM`, used until the installation reports its own. */
function useClock(): string {
  const read = () => {
    const d = new Date();
    return [d.getHours(), d.getMinutes()].map((n) => String(n).padStart(2, "0")).join(":");
  };
  const [time, setTime] = React.useState(read);
  React.useEffect(() => {
    const id = setInterval(() => setTime(read()), 10_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

/**
 * Schedule (Figma `Schedule` 356:1075): the scenes of a day on a 24 h timeline with a now marker.
 * The schedule runs in the installation, so it goes on without any pult; this shows it and lets
 * the studio (or, with `jump: "control"`, whoever holds control) jump to a slot.
 */
export function Schedule({
  control: c,
  value,
  onChange,
  disabled,
  studio,
}: ControlProps<"schedule">) {
  const t = useTheme();
  const s = showState(c, value);
  const clock = useClock();
  const now = s.now ?? clock;
  const slots = sortedSlots(s.slots);
  const active = slots.find((x) => x.id === s.active) ?? slotAt(slots, now);
  const canJump = !disabled && (c.jump === "control" || !!studio);
  return (
    <ControlFrame label={c.label} value={now} disabled={disabled} className="gap-3">
      <View className="flex-1 gap-3">
        <View
          accessible
          accessibilityRole="image"
          accessibilityLabel={`Timeline, now ${now}${active ? `, ${active.label}` : ""}`}
        >
          <Surface
            depth="inset"
            radius="md"
            className="justify-center"
            style={{ height: 36, borderRadius: 10 }}
          >
            {timelineBlocks(slots).map((b) => (
              <View
                key={b.key}
                style={{
                  position: "absolute",
                  top: 4,
                  height: 28,
                  left: `${b.from * 100}%`,
                  width: `${(b.to - b.from) * 100}%`,
                  paddingHorizontal: 1,
                }}
              >
                <View
                  style={{
                    flex: 1,
                    borderRadius: 6,
                    backgroundColor: b.slot.quiet ? t.control.tick : t.control.fill,
                  }}
                />
              </View>
            ))}
            <View
              testID="schedule-now"
              style={{
                position: "absolute",
                top: 0,
                height: 36,
                width: 2,
                marginLeft: -1,
                left: `${(minutesOf(now) / 1440) * 100}%`,
                backgroundColor: t.color.text,
              }}
            />
          </Surface>
          <View className="mt-3 h-[18px] flex-row justify-between">
            {HOURS.map((h) => (
              <Text key={h} className="text-muted-foreground font-mono text-sm leading-[18px]">
                {h}
              </Text>
            ))}
          </View>
        </View>
        <Surface depth="inset" radius="md" className="min-h-0 flex-1 overflow-hidden">
          {slots.length ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={{ paddingVertical: 4, paddingHorizontal: 12 }}
            >
              {slots.map((x) => (
                <SlotRow
                  key={x.id}
                  slot={x}
                  active={x.id === active?.id}
                  onPress={canJump ? () => onChange({ patch: { jump: x.id } }) : undefined}
                />
              ))}
            </ScrollView>
          ) : (
            <View className="flex-1 items-center justify-center">
              <Text className="text-muted-foreground text-sm">No schedule yet</Text>
            </View>
          )}
        </Surface>
      </View>
    </ControlFrame>
  );
}

function SlotRow({
  slot,
  active,
  onPress,
}: {
  slot: ScheduleSlot;
  active: boolean;
  onPress?: (() => void) | undefined;
}) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole={onPress ? "button" : "text"}
      accessibilityLabel={`${slot.time} ${slot.label}${active ? ", on now" : ""}`}
      accessibilityHint={onPress ? "Jumps to this part of the day" : undefined}
      hitSlop={{ top: 4, bottom: 4 }}
      className="h-9 flex-row items-center gap-3"
    >
      <Text
        className="font-mono text-sm"
        style={{ color: active ? t.control.fill : t.color.textMuted }}
      >
        {slot.time}
      </Text>
      <Text
        className={active ? "text-foreground flex-1 text-sm" : "text-muted-foreground flex-1 text-sm"}
        numberOfLines={1}
      >
        {slot.label}
      </Text>
      {active && <Led on />}
    </Pressable>
  );
}
