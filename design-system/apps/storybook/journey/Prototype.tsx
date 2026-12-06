import tryJson from "@osc/schema/examples/try-the-demo.json";
import { parseConfig, screenPults } from "@osc/schema";
import {
  Backdrop,
  Button,
  Chip,
  ClientLogo,
  ClockCounterClockwiseIcon,
  ConnectForm,
  ConnectOptions,
  ConnectionStatus,
  ControlServicesProvider,
  DeviceMobileIcon,
  Dialog,
  Drawer,
  DrawerHeader,
  GearSixIcon,
  EdgeSwipe,
  InfoCard,
  InfoIcon,
  Inspector,
  InstallationActions,
  LifebuoyIcon,
  ListCard,
  ListRow,
  Loader,
  Note,
  PultHeader,
  PultPager,
  PultProvider,
  PultStore,
  QrCodeIcon,
  ScanIcon,
  Scrim,
  Section,
  SheetScaffold,
  SheetToolbar,
  StatTile,
  ThemeProvider,
  VibrateIcon,
  Viewfinder,
  WarningIcon,
  WifiSlashIcon,
  formFactor,
  useTheme,
  type FormFactor,
} from "@osc/ui";
import { Text } from "@osc/ui/components/ui/text";
import { SAMPLE_TEAL, SAMPLE_WALL } from "@osc/ui/stories/images";
import { storyServices } from "@osc/ui/stories/services";
import QRCode from "qrcode";
import * as React from "react";
import { Image, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Path, Rect } from "react-native-svg";
import { edgeFor, nodeById, type NodeId } from "./flow";

/**
 * The app's journey as a clickable prototype, made of the same design-system components the app's
 * routes (`apps/mobile/src/app`) compose. What the app gets from the bridge and the router — the
 * session, the config, navigation — is replaced by a small state machine that may move only along
 * the edges of `flow.ts`: a button here goes where the Journey map says, or the story throws.
 *
 * Prototype rules (not app behaviour): PIN 0000 answers "Wrong PIN"; tapping the viewfinder stands
 * in for a recognised QR; "Connection drops" is the `simulate` arg.
 */

const CLIENT = "Aurora Hall";
const WRONG_PIN = "0000";

const config = (() => {
  const parsed = parseConfig(tryJson);
  if (!parsed.ok) throw new Error("try-the-demo.json is not a valid config");
  return parsed.config;
})();

interface State {
  node: NodeId;
  /** Connected to the in-app demo rather than a paired installation. */
  demo: boolean;
  /** The last connect attempt used the wrong PIN. */
  wrongPin: boolean;
}

export interface PrototypeProps {
  /** Screen the prototype opens on (each screen story starts at its node). */
  start?: NodeId;
  /** Advance on its own from loading to the pult, like the handshake does. */
  autoAdvance?: boolean;
  /** System events that are not taps. */
  simulate?: "none" | "connection drops";
  /** Start connected to the demo (Otakoyi branding) instead of a paired client. */
  demo?: boolean;
  /**
   * Lighter render for the Journey map's thumbnails: behind a sheet the pult is drawn without its
   * controls (a page of Skia canvases per thumbnail would exceed the browser's WebGL contexts).
   */
  still?: boolean;
  /** Called on every move, with the edge taken (for the play tests and the actions panel). */
  onNavigate?: (move: { from: NodeId; to: NodeId; trigger: string }) => void;
}

export function Prototype({
  start = "connect",
  autoAdvance = true,
  simulate = "none",
  demo = false,
  still = false,
  onNavigate,
}: PrototypeProps) {
  const [s, setS] = React.useState<State>({
    node: start,
    demo,
    wrongPin: start === "loading-error",
  });
  const [width, setWidth] = React.useState(0);
  const ff: FormFactor = formFactor(width || 390);

  // Moves only along the journey's edges (throws on a transition the map doesn't have).
  const go = React.useCallback(
    (trigger: string, patch: Partial<State> = {}) =>
      setS((cur) => {
        const e = edgeFor(cur.node, trigger);
        onNavigate?.({ from: e.from, to: e.to, trigger: e.trigger });
        return { ...cur, ...patch, node: e.to };
      }),
    [onNavigate],
  );

  React.useEffect(
    () => setS((c) => ({ ...c, node: start, demo, wrongPin: start === "loading-error" })),
    [start, demo],
  );

  // Loading → pult (or → can't connect) after the minimum time, like the handshake.
  React.useEffect(() => {
    if (s.node !== "loading" || !autoAdvance) return;
    const t = setTimeout(() => go(s.wrongPin ? "No answer or wrong PIN" : "Handshake done"), 1200);
    return () => clearTimeout(t);
  }, [s.node, s.wrongPin, autoAdvance, go]);

  React.useEffect(() => {
    if (simulate === "connection drops" && s.node === "pult") go("Connection drops");
  }, [simulate, s.node, go]);

  const node = nodeById(s.node);
  const base: NodeId =
    s.node === "manual"
      ? s.wrongPin
        ? "loading-error"
        : "connect"
      : ["settings", "installation", "pairing", "lost"].includes(s.node)
        ? "pult"
        : s.node;

  return (
    <View
      className="bg-background flex-1 overflow-hidden"
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      testID={`journey-${s.node}`}
      accessibilityLabel={`Prototype · ${node.title}`}
    >
      {base === "connect" && <ConnectScreen ff={ff} go={go} />}
      {base === "scan" && <ScanScreen ff={ff} go={go} />}
      {(base === "loading" || base === "loading-error") && (
        <LoadingScreen ff={ff} error={base === "loading-error"} demo={s.demo} go={go} />
      )}
      {base === "pult" && (
        <PultScreen ff={ff} state={s} go={go} bare={still && s.node !== "pult"} />
      )}

      {s.node === "manual" && (
        <Presented ff={ff} detent={0.62}>
          <ConnectForm
            initialAddress={s.wrongPin ? "aurora-hall.local" : ""}
            error={
              s.wrongPin ? "Wrong PIN. Check the PIN on the installation's screen." : undefined
            }
            onCancel={() => go("Cancel")}
            onSubmit={(p) => go("Connect", { demo: false, wrongPin: p.pin === WRONG_PIN })}
          />
        </Presented>
      )}
      {ff === "phone" && s.node === "settings" && (
        <Presented ff={ff} detent="large">
          <SettingsContent state={s} go={go} variant="sheet" />
        </Presented>
      )}
      {ff === "phone" && s.node === "installation" && (
        <Presented ff={ff} detent="large">
          <SheetScaffold
            header={<SheetToolbar title="Installation" onClose={() => go("Close")} />}
            contentContainerClassName="px-4 pb-10 pt-4"
          >
            <InstallationContent demo={s.demo} />
          </SheetScaffold>
        </Presented>
      )}
      {s.node === "pairing" && (
        <Presented ff={ff} detent="large">
          <Dialog
            icon={QrCodeIcon}
            title="Pair another device"
            description="Scan with Otakoyi Control or the phone's camera, on the installation's Wi-Fi."
            actions={<Button label="Done" className="flex-1" onPress={() => go("Done")} />}
          >
            <View className="items-center gap-3 py-2">
              <QrCode value="otakoyi-control://connect?bridge=ws%3A%2F%2Faurora-hall.local%3A8080%2Fws&pin=2468" />
              <Text className="text-muted-foreground text-center font-mono text-xs">
                http://aurora-hall.local:8080 · PIN 2468
              </Text>
            </View>
          </Dialog>
        </Presented>
      )}
      {s.node === "lost" && (
        <Presented ff={ff} detent="medium">
          <Dialog
            icon={WifiSlashIcon}
            title="Connection lost"
            description={`Reconnecting to ${CLIENT}… Check that this device is on the installation's Wi-Fi.`}
            actions={
              <>
                <Button
                  label="Forget"
                  variant="secondary"
                  className="flex-1"
                  onPress={() => go("Forget")}
                />
                <Button label="OK" className="flex-1" onPress={() => go("OK")} />
              </>
            }
          />
        </Presented>
      )}
    </View>
  );
}

type Go = (trigger: string, patch?: Partial<State>) => void;

/** Connect and Scan carry the studio's look, whatever the client brand (as in the app). */
function StudioTheme({ children }: { children: React.ReactNode }) {
  const mode = useTheme().mode;
  const brand = React.useMemo(() => ({ mode }), [mode]);
  return <ThemeProvider brand={brand}>{children}</ThemeProvider>;
}

function SafeArea({ children }: { children: React.ReactNode }) {
  const i = useSafeAreaInsets();
  return (
    <View
      className="flex-1"
      style={{
        paddingTop: i.top,
        paddingBottom: i.bottom,
        paddingLeft: i.left,
        paddingRight: i.right,
      }}
    >
      {children}
    </View>
  );
}

function ConnectScreen({ ff, go }: { ff: FormFactor; go: Go }) {
  return (
    <StudioTheme>
      <SafeArea>
        <View className={ff === "tablet" ? "flex-1" : "w-full max-w-md flex-1 self-center"}>
          <ConnectOptions
            layout={ff}
            onScan={() => go("Scan pairing QR")}
            onEnterAddress={() => go("Enter address and PIN", { wrongPin: false })}
            onDemo={() => go("Try the demo", { demo: true, wrongPin: false })}
          />
        </View>
      </SafeArea>
    </StudioTheme>
  );
}

function ScanScreen({ ff, go }: { ff: FormFactor; go: Go }) {
  return (
    <StudioTheme>
      <SafeArea>
        <SheetToolbar title="Scan pairing QR" onClose={() => go("Close")} />
        <View className="flex-1 items-center justify-center gap-6 px-6">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="QR recognised"
            accessibilityHint="Prototype: stands in for pointing the camera at the installation's QR"
            onPress={() => go("QR recognised", { demo: false, wrongPin: false })}
          >
            <Viewfinder size={ff}>
              <Image
                source={SAMPLE_WALL}
                style={{ width: "100%", height: "100%" }}
                resizeMode="cover"
              />
            </Viewfinder>
          </Pressable>
          <Note>Point the camera at the QR on the installation's screen.</Note>
        </View>
      </SafeArea>
    </StudioTheme>
  );
}

function LoadingScreen({
  ff,
  error,
  demo,
  go,
}: {
  ff: FormFactor;
  error: boolean;
  demo: boolean;
  go: Go;
}) {
  const i = useSafeAreaInsets();
  const tablet = ff === "tablet";
  return (
    <Backdrop source={SAMPLE_TEAL}>
      <View
        className="flex-1 items-center justify-center gap-7 px-6"
        style={{ paddingTop: i.top + 12, paddingBottom: i.bottom }}
      >
        {demo ? (
          <ClientLogo
            name="Otakoyi"
            subtitle="Demo · Simulated installation"
            size={tablet ? "xl" : "lg"}
          />
        ) : (
          <ClientLogo name="Aurora" subtitle="Hall · Lobby" size={tablet ? "xl" : "lg"} />
        )}
        <View className="w-full max-w-sm items-center gap-6">
          {error ? (
            <View className="gap-3 self-stretch">
              <Text className="text-foreground text-lg font-semibold">Wrong PIN</Text>
              <InfoCard icon={WarningIcon}>
                {`${CLIENT} didn't accept the PIN. Check the PIN on the installation's screen.`}
              </InfoCard>
              <View className="flex-row gap-3">
                <Button
                  label="Retry"
                  className="flex-1"
                  onPress={() => go("Retry", { wrongPin: false })}
                />
                <Button
                  label="Enter address"
                  variant="secondary"
                  className="flex-1"
                  onPress={() => go("Enter address")}
                />
              </View>
            </View>
          ) : (
            <Loader label={demo ? "Starting the demo…" : `Connecting to ${CLIENT}…`} />
          )}
        </View>
      </View>
    </Backdrop>
  );
}

function PultScreen({
  ff,
  state,
  go,
  bare,
}: {
  ff: FormFactor;
  state: State;
  go: Go;
  bare?: boolean;
}) {
  const pult = React.useMemo(() => {
    const pults = screenPults(config);
    return pults.find((p) => p.formFactor === ff) ?? pults[0]!;
  }, [ff]);
  const store = React.useMemo(() => new PultStore(config, pult, { send: () => {} }), [pult]);
  const services = React.useMemo(storyServices, []);
  return (
    <PultProvider store={store}>
      <ControlServicesProvider value={services}>
        <SafeArea>
          <PultHeader
            name={ff === "tablet" ? (state.demo ? config.installation.name : CLIENT) : undefined}
            connection={state.node === "lost" ? "offline" : "online"}
            mode="control"
            onOpenSettings={() => go("Settings")}
            onOpenInstallation={() => go("Installation")}
          />
          {state.demo && <DemoBanner />}
          {bare ? <View className="flex-1" /> : <PultPager key={pult.id} pages={pult.pages} />}
        </SafeArea>
        {ff === "phone" && <EdgeSwipe side="left" onOpen={() => go("Settings")} />}
        <EdgeSwipe side="right" onOpen={() => go("Installation")} />
        {ff === "tablet" && (
          <Inspector
            open={state.node === "installation"}
            onClose={() => go("Close")}
            title="Installation"
          >
            <InstallationContent demo={state.demo} />
          </Inspector>
        )}
        {ff === "tablet" && (
          <Drawer open={state.node === "settings"} onClose={() => go("Close")} label="Settings">
            <SettingsContent state={state} go={go} variant="drawer" />
          </Drawer>
        )}
      </ControlServicesProvider>
    </PultProvider>
  );
}

/** As `apps/mobile/src/components/DemoBanner.tsx`. */
function DemoBanner() {
  return (
    <View
      className="bg-card mx-4 mb-2 min-h-12 flex-row items-center gap-2.5 py-1 pl-3 pr-3"
      style={{ borderRadius: 14 }}
    >
      <Chip label="DEMO" tone="primary" />
      <Text className="text-muted-foreground flex-1 text-sm" numberOfLines={1}>
        Simulated installation
      </Text>
    </View>
  );
}

/** As `apps/mobile/src/components/SettingsContent.tsx`, without the pushed pages. */
function SettingsContent({
  state,
  go,
  variant,
}: {
  state: State;
  go: Go;
  variant: "sheet" | "drawer";
}) {
  const [haptics, setHaptics] = React.useState(true);
  const [awake, setAwake] = React.useState(true);
  return (
    <SheetScaffold
      header={
        variant === "drawer" ? (
          <DrawerHeader title="Settings" onClose={() => go("Close")} />
        ) : (
          <SheetToolbar title="Settings" onClose={() => go("Close")} />
        )
      }
      contentContainerClassName={`gap-6 px-4 pb-10 ${variant === "drawer" ? "pt-2" : "pt-3"}`}
    >
      <Section title="Pairing">
        <ListCard>
          <ListRow
            icon={QrCodeIcon}
            title="Show pairing QR on installation"
            onPress={() => go("Show pairing QR on installation")}
            disabled={state.demo}
          />
          <ListRow
            icon={ScanIcon}
            title="Pair another installation"
            onPress={() => go("Pair another installation")}
          />
        </ListCard>
      </Section>
      <Section title="Control preferences">
        <ListCard>
          <ListRow
            icon={VibrateIcon}
            title="Haptics"
            trailing="switch"
            checked={haptics}
            onCheckedChange={setHaptics}
          />
          <ListRow
            icon={DeviceMobileIcon}
            title="Keep screen awake"
            trailing="switch"
            checked={awake}
            onCheckedChange={setAwake}
          />
        </ListCard>
      </Section>
      <Section title="Developer">
        <ListCard>
          <ListRow icon={InfoIcon} title="Debug" value="Bridge, OSC log" />
        </ListCard>
      </Section>
      <Section title="About">
        <ListCard>
          <ListRow icon={ClockCounterClockwiseIcon} title="What's new" value="v1.0.0" />
          <ListRow icon={LifebuoyIcon} title="Help & support" />
          <ListRow icon={InfoIcon} title="App version" trailing="value" value="1.0.0 (1)" />
        </ListCard>
      </Section>
      <Section title="Account">
        <ListCard>
          <ListRow
            icon={GearSixIcon}
            title={state.demo ? "Exit demo" : "Forget this installation"}
            trailing="destructive"
            onPress={() => go(state.demo ? "Exit demo" : "Forget this installation")}
          />
        </ListCard>
      </Section>
    </SheetScaffold>
  );
}

/** As `apps/mobile/src/components/InstallationContent.tsx` (main view). */
function InstallationContent({ demo }: { demo: boolean }) {
  const [modes, setModes] = React.useState<Record<string, boolean>>({ idle: false });
  return (
    <View className="gap-6">
      <View className="gap-3 pr-14">
        <Text className="text-muted-foreground tracking-overline text-xs font-medium uppercase">
          Installation
        </Text>
        <Text className="text-foreground text-xl font-semibold" numberOfLines={1}>
          {demo ? config.installation.name : CLIENT}
        </Text>
        <ConnectionStatus state="online" />
      </View>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <StatTile label="Uptime" value="3 h 12 min" block />
        </View>
        <View className="flex-1">
          <StatTile label="Devices" value="2" block />
        </View>
      </View>
      <InstallationActions
        modeState={modes}
        onModeChange={(id, on) => setModes((m) => ({ ...m, [id]: on }))}
      />
      <ListCard>
        <ListRow icon={ClockCounterClockwiseIcon} title="Activity" />
        <ListRow icon={InfoIcon} title="Debug" subtitle="Bridge · OSC log" />
      </ListCard>
    </View>
  );
}

/**
 * Stand-in for the native presentations, filling the device frame: on iPhone a system sheet
 * (grabber; large or medium detent) over the dimmed screen, on iPad a centred form sheet.
 */
function Presented({
  ff,
  detent,
  children,
}: {
  ff: FormFactor;
  /** iPhone detent: large, medium, or a fraction of the screen height. */
  detent: "large" | "medium" | number;
  children: React.ReactNode;
}) {
  const t = useTheme();
  const i = useSafeAreaInsets();
  const phone = ff === "phone";
  // With the keyboard up an iPhone sheet rises to its large detent, so the field stays in view.
  const keyboard = i.bottom > 100;
  const top =
    detent === "large" || keyboard
      ? i.top + 10
      : `${100 - (detent === "medium" ? 0.55 : detent) * 100}%`;
  return (
    <View style={{ position: "absolute", inset: 0 }}>
      <Scrim />
      <View
        style={
          phone
            ? {
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                top,
                borderTopLeftRadius: 28,
                borderTopRightRadius: 28,
                backgroundColor: t.color.sheet,
                paddingBottom: i.bottom,
                overflow: "hidden",
              }
            : {
                position: "absolute",
                alignSelf: "center",
                top: "10%",
                width: 540,
                maxWidth: "92%",
                height: detent === "medium" ? "62%" : "80%",
                borderRadius: 28,
                backgroundColor: t.color.sheet,
                overflow: "hidden",
              }
        }
      >
        {phone && (
          <View
            style={{
              alignSelf: "center",
              marginTop: 6,
              width: 36,
              height: 5,
              borderRadius: 3,
              backgroundColor: t.control.tick,
            }}
          />
        )}
        <View className="flex-1">{children}</View>
      </View>
    </View>
  );
}

/** Pairing QR, as `apps/mobile/src/components/QrCode.tsx` (dark modules on a white quiet zone). */
function QrCode({ value, size = 200 }: { value: string; size?: number }) {
  const { d, n } = React.useMemo(() => {
    const qr = QRCode.create(value, { errorCorrectionLevel: "M" });
    const n = qr.modules.size;
    let d = "";
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) if (qr.modules.get(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
    return { d, n };
  }, [value]);
  return (
    <View
      accessibilityRole="image"
      accessibilityLabel="Pairing QR code"
      style={{ borderRadius: 12, overflow: "hidden" }}
    >
      <Svg width={size} height={size} viewBox={`0 0 ${n + 4} ${n + 4}`}>
        {/* A QR is black on white in every theme, so any camera reads it (as in the app). */}
        <Rect x={0} y={0} width={n + 4} height={n + 4} fill="white" />
        <Path d={d} fill="black" />
      </Svg>
    </View>
  );
}
