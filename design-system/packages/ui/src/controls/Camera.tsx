import {
  cameraMessage,
  cameraView,
  createFramePump,
  showState,
  type CameraState,
} from "@osc/controls";
import * as React from "react";
import { AppState, Pressable, View } from "react-native";
import { Button, IconButton } from "../chrome/Button";
import { Text } from "../components/ui/text";
import { Surface } from "../ds/depth";
import { Glyph } from "../ds/Glyph";
import { ArrowsClockwiseIcon, CameraIcon, FlashlightIcon } from "../ds/icons";
import { MenuSwitch } from "../forms/MenuSwitch";
import { cn } from "../lib/utils";
import { useControlServices } from "../platform/services";
import type { ControlProps } from "./types";
import { useLayout } from "./useLayout";

/** Header value (Figma): `Back · 720p`, `Back · torch`, `Front · 720p`, `—` while off. */
function readout(s: CameraState, quality: string): string {
  if (!s.on) return "—";
  return `${s.facing === "front" ? "Front" : "Back"} · ${s.torch ? "torch" : quality}`;
}

/** Below this body height Open Settings moves into the message line. */
const WITH_BUTTON = 330;

/**
 * Camera (Figma `Camera` 215:862): the phone's camera as a live picture in the installation. The
 * switch turns it on; over the preview are Flip and, for a back camera that has one, the torch.
 * Frames go to the bridge one at a time (`createFramePump`), nothing is recorded. It stops when
 * the app goes to the background or the device loses control.
 */
export function Camera({ control: c, value, onChange, disabled }: ControlProps<"camera">) {
  const { camera, cameraFeed, pult } = useControlServices();
  const { size, onLayout } = useLayout();
  const s = showState(c, value);
  /** This device is the one filming (the state may also be on because another device does). */
  const [mine, setMine] = React.useState(false);
  const [denied, setDenied] = React.useState(false);
  const [lost, setLost] = React.useState(false);
  const [missing, setMissing] = React.useState(false);
  const [torchable, setTorchable] = React.useState(false);
  const onChangeRef = React.useRef(onChange);
  onChangeRef.current = onChange;

  React.useEffect(() => {
    if (!camera.available) return;
    let alive = true;
    camera.permission().then(
      (p) => alive && setDenied(p === "denied"),
      () => {},
    );
    return () => {
      alive = false;
    };
  }, [camera]);

  const stop = React.useCallback((report: boolean) => {
    setMine(false);
    setTorchable(false);
    if (report) onChangeRef.current({ patch: { on: false } });
  }, []);
  // Control lost: this device may no longer send. The bridge switches the camera off by itself.
  React.useEffect(() => {
    if (disabled) stop(false);
  }, [disabled, stop]);
  // Switched off elsewhere (the bridge, the installation): release the camera here too.
  const wasOn = React.useRef(s.on);
  React.useEffect(() => {
    if (wasOn.current && !s.on) stop(false);
    wasOn.current = s.on;
  }, [s.on, stop]);
  const filming = React.useRef(false);
  filming.current = mine;
  React.useEffect(() => {
    const sub = AppState.addEventListener("change", (a) => {
      if (a !== "active" && filming.current) stop(true);
    });
    return () => sub.remove();
  }, [stop]);
  // Leaving the pult page unmounts the control: the camera must not stay on.
  React.useEffect(
    () => () => {
      if (filming.current) onChangeRef.current({ patch: { on: false } });
    },
    [],
  );

  const pump = React.useMemo(
    () =>
      mine
        ? createFramePump((jpeg: Blob | ArrayBuffer | Uint8Array) => cameraFeed.send(pult, c.id, jpeg), {
            fps: c.fps,
            onLost: () => {
              setLost(true);
              stop(true);
            },
          })
        : null,
    [mine, cameraFeed, pult, c.id, c.fps, stop],
  );
  React.useEffect(() => () => pump?.stop(), [pump]);

  const toggle = async (on: boolean) => {
    if (!on) return stop(true);
    setLost(false);
    if (!(await camera.requestPermission())) return setDenied(true);
    setDenied(false);
    setMine(true);
    onChangeRef.current({ patch: { on: true } });
  };

  const view = cameraView({
    on: s.on && mine,
    denied,
    available: camera.available && !missing,
    lost,
    disabled: !!disabled,
  });
  const live = view === "live";
  const settings = view === "denied" && camera.openSettings;
  const roomy = size.height >= WITH_BUTTON;
  // The preview keeps 16:9 inside the card, whatever the cell's shape.
  const [box, setBox] = React.useState({ w: 0, h: 0 });
  const w = Math.min(box.w, (box.h * 16) / 9);
  const View16x9 = camera.View;

  return (
    <View className={cn("flex-1 gap-3", disabled && "opacity-40")} onLayout={onLayout}>
      <View className="h-7 flex-row items-center gap-2.5">
        <Text
          className="text-muted-foreground flex-1 text-xs font-medium uppercase tracking-overline"
          numberOfLines={1}
        >
          {c.label}
        </Text>
        <Text
          className={cn("font-mono text-sm", live ? "text-foreground" : "text-muted-foreground")}
        >
          {readout(live || view === "viewOnly" ? s : { ...s, on: false }, c.quality)}
        </Text>
        <MenuSwitch
          value={live || (view === "viewOnly" && s.on)}
          onValueChange={(v) => void toggle(v)}
          label={`${c.label ?? c.id}: show on the installation`}
          disabled={!["off", "live", "lost"].includes(view)}
        />
      </View>
      <Surface
        depth="raised"
        radius="lg"
        className="min-h-0 flex-1 p-4"
        // A tall cell does not stretch the card past its 16:9 picture.
        style={box.w ? { maxHeight: (box.w * 9) / 16 + 32 } : undefined}
      >
        <View
          className="min-h-0 flex-1 items-center justify-center"
          onLayout={(e) => {
            const { width, height } = e.nativeEvent.layout;
            setBox((b) => (b.w === width && b.h === height ? b : { w: width, h: height }));
          }}
        >
          <Surface
            depth="inset"
            radius="md"
            className="items-center justify-center overflow-hidden"
            style={{ width: w, height: (w * 9) / 16 }}
            testID={`camera-preview-${c.id}`}
          >
            {live && View16x9 ? (
              <>
                <View className="absolute inset-0">
                  <View16x9
                    facing={s.facing}
                    torch={s.torch}
                    quality={c.quality}
                    fps={c.fps}
                    onFrame={(f) => pump?.push(f)}
                    onReady={(r) => setTorchable(r.torch)}
                    onError={() => {
                      setMissing(true);
                      stop(true);
                    }}
                  />
                </View>
                {s.facing === "back" && torchable && (
                  <View className="absolute bottom-3 left-3">
                    <IconButton
                      icon={FlashlightIcon}
                      label={s.torch ? "Turn the torch off" : "Turn the torch on"}
                      active={s.torch}
                      onPress={() => onChange({ patch: { torch: !s.torch } })}
                    />
                  </View>
                )}
                <View className="absolute bottom-3 right-3">
                  <IconButton
                    icon={ArrowsClockwiseIcon}
                    label={s.facing === "back" ? "Use the front camera" : "Use the back camera"}
                    onPress={() =>
                      onChange({ patch: { facing: s.facing === "back" ? "front" : "back" } })
                    }
                  />
                </View>
              </>
            ) : (
              <Glyph icon={CameraIcon} tone="muted" size={32} />
            )}
          </Surface>
        </View>
      </Surface>
      <View className="min-h-[18px] flex-row items-center gap-2">
        <Text
          className={cn(
            "shrink text-sm",
            view === "denied" || view === "lost" ? "text-status-critical" : "text-muted-foreground",
          )}
          numberOfLines={2}
          accessibilityLiveRegion="polite"
        >
          {cameraMessage(view, s)}
        </Text>
        {settings && !roomy && (
          <Pressable accessibilityRole="button" onPress={settings} hitSlop={8}>
            <Text className="text-foreground text-sm font-semibold">Open Settings</Text>
          </Pressable>
        )}
      </View>
      {settings && roomy && (
        <Button label="Open Settings" variant="secondary" block className="h-12" onPress={settings} />
      )}
    </View>
  );
}
