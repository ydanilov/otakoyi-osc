import { showState } from "@osc/controls";
import * as React from "react";
import { View } from "react-native";
import { Text } from "../components/ui/text";
import { Surface } from "../ds/depth";
import { ControlFrame } from "./ControlFrame";
import { Pad, PadLabel } from "./discrete";
import type { ControlProps } from "./types";

/**
 * Cue list (Figma `Cue List` 355:889): the cue on stage and the next one over Back / GO / Skip.
 * GO fires the next cue, Back fires the one before, Skip moves the pointer without firing. Which
 * message each sends is in @osc/controls (show.ts); cues go out by value.
 */
export function CueList({ control: c, value, onChange, disabled }: ControlProps<"cueList">) {
  const s = showState(c, value);
  const last = c.cues.length - 1;
  const current = c.cues[s.cue];
  const next = c.cues[s.next];
  const key = (label: string, hint: string, off: boolean, act: () => void, go = false) => (
    <View className={go ? "flex-[3]" : "flex-[2]"}>
      <Pad
        look={go && !off ? "primary" : "rest"}
        disabled={disabled || off}
        onPress={act}
        accessibilityRole="button"
        accessibilityLabel={hint}
        accessibilityState={{ disabled: disabled || off }}
        style={off && !disabled ? { opacity: 0.4 } : undefined}
      >
        <PadLabel pressed={go && !off}>{label}</PadLabel>
      </Pad>
    </View>
  );
  return (
    <ControlFrame
      label={c.label}
      value={`${s.cue < 0 ? "–" : s.cue + 1} / ${c.cues.length}`}
      disabled={disabled}
      className="gap-3"
    >
      <View className="flex-1 gap-3">
        <Surface
          depth="inset"
          radius="md"
          className="h-[84px] justify-center px-4"
          accessible
          accessibilityLiveRegion="polite"
          accessibilityLabel={`${current ? `On stage: ${current.label}` : "Not started"}. ${next ? `Next: ${next.label}` : "End of the list"}`}
        >
          <Text
            className="text-foreground font-mono text-2xl font-bold"
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {current?.label ?? "Ready"}
          </Text>
          <Text className="text-muted-foreground font-mono text-sm" numberOfLines={1}>
            {next ? `Next  ${next.label}` : "End of the list"}
          </Text>
        </Surface>
        <View className="min-h-touch flex-1 flex-row gap-3" style={{ maxHeight: 88 }}>
          {key("Back", `Back to ${c.cues[s.cue - 1]?.label ?? "the previous cue"}`, s.cue < 1, () =>
            onChange({ patch: { go: s.cue - 1 } }),
          )}
          {key(
            "GO",
            next ? `Go: ${next.label}` : "Go",
            !next,
            () => onChange({ patch: { go: s.next } }),
            true,
          )}
          {key("Skip", next ? `Skip ${next.label}` : "Skip", s.next >= last, () =>
            onChange({ patch: { next: s.next + 1 } }),
          )}
        </View>
      </View>
    </ControlFrame>
  );
}
