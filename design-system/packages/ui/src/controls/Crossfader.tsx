import { showState, type Deck } from "@osc/controls";
import { Control, type ControlOf } from "@osc/schema";
import * as React from "react";
import { Image, View } from "react-native";
import { Text } from "../components/ui/text";
import { Surface } from "../ds/depth";
import { useControlServices } from "../platform/services";
import { useTheme } from "../theme/ThemeProvider";
import { ControlFrame } from "./ControlFrame";
import { Fader } from "./Fader";
import type { ControlProps } from "./types";
import { useLayout } from "./useLayout";

/** One deck: its preview over its letter and scene name; the louder deck's letter is lit. */
function DeckPreview({ side, deck, lit }: { side: "A" | "B"; deck: Deck; lit: boolean }) {
  const t = useTheme();
  const { asset } = useControlServices();
  const source = deck.image ? asset(deck.image) : null;
  return (
    <View
      className="flex-1 gap-1.5"
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Deck ${side}: ${deck.label}${lit ? ", leading" : ""}`}
    >
      <Surface depth="inset" radius="md" className="min-h-0 flex-1 overflow-hidden">
        {source && (
          <Image
            source={source}
            resizeMode="cover"
            style={{ position: "absolute", width: "100%", height: "100%" }}
          />
        )}
      </Surface>
      <View className="h-[18px] flex-row items-center gap-1.5">
        <Text
          className="font-mono text-sm"
          style={{ color: lit ? t.control.fill : t.color.textMuted }}
        >
          {side}
        </Text>
        <Text
          className="text-foreground shrink text-xs font-medium uppercase tracking-overline"
          numberOfLines={1}
        >
          {deck.label}
        </Text>
      </View>
    </View>
  );
}

/**
 * Crossfader (Figma `Crossfader` 356:955): A/B mix under a preview of both decks. It sends the
 * same value as a fader with `mode: "crossfade"`. Scene names and pictures come from the
 * installation (`<address>/a`, `<address>/b`); until then the config's are shown.
 */
export function Crossfader({ control: c, value, onChange, disabled }: ControlProps<"crossfader">) {
  const s = showState(c, value);
  const { size, onLayout } = useLayout();
  const fader = React.useMemo(
    () =>
      Control.parse({
        id: `${c.id}-fader`,
        type: "fader",
        orientation: "horizontal",
        address: c.address,
        showValue: false,
        default: c.default,
        throttleHz: c.throttleHz,
      }) as ControlOf<"fader">,
    [c.id, c.address, c.default, c.throttleHz],
  );
  return (
    <ControlFrame
      label={c.label}
      value={`${Math.round(s.mix * 100)}%`}
      disabled={disabled}
      className="gap-3"
    >
      <View className="flex-1 gap-3">
        <View
          className="min-h-0 flex-1 flex-row gap-3"
          onLayout={onLayout}
          // A tall cell leaves room below the fader instead of stretching the pictures upright.
          style={size.width ? { maxHeight: ((size.width - 12) / 2) * 0.75 + 24 } : undefined}
        >
          <DeckPreview side="A" deck={s.a} lit={s.mix < 0.5} />
          <DeckPreview side="B" deck={s.b} lit={s.mix > 0.5} />
        </View>
        <View style={{ height: 56 }}>
          <Fader
            control={fader}
            name={`${c.label ?? c.id}: A to B`}
            value={s.mix}
            onChange={(v) => !disabled && typeof v === "number" && onChange({ patch: { mix: v } })}
          />
        </View>
        {disabled && <View className="absolute inset-0" />}
      </View>
    </ControlFrame>
  );
}
