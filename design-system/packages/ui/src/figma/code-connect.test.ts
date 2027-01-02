import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import * as schema from "@osc/schema";
import { describe, expect, it } from "vitest";

/**
 * Sensor for the Figma ↔ code component contract (Code Connect, docs/figma.md).
 * - every library component is connected, drawn inline by another component, or Figma-only
 * - every template runs for every combination of its Figma variants
 * - every snippet it can produce is written to snippets.tsx, so `pnpm typecheck` fails when a prop
 *   or a schema field a template uses no longer exists. After a wanted change: `vitest run -u`.
 */
type Prop = string | boolean | string[] | { icon: string } | { slot: true };
interface Entry {
  figma: string;
  node: string;
  status: "connected" | "inline" | "figmaOnly";
  template?: string;
  code?: string;
  why?: string;
  props?: Record<string, Prop>;
}
interface Doc {
  figmaNode: string;
  component: string;
  source: string;
  template: string;
}
interface Result {
  example: string;
  imports: string[];
  id: string;
  metadata: { props?: Record<string, unknown> };
}

const root = path.resolve(__dirname, "../..");
const registry = JSON.parse(readFileSync(path.join(root, "figma/components.json"), "utf8"))
  .components as Entry[];

const outFile = path.join(mkdtempSync(path.join(tmpdir(), "code-connect-")), "out.json");
execFileSync(
  process.execPath,
  [
    path.resolve(root, "../../../node_modules/@figma/code-connect/bin/figma"),
    ..."connect parse --exit-on-unreadable-files --skip-update-check --outFile".split(" "),
    outFile,
  ],
  { cwd: root, stdio: "pipe" },
);
const docs = JSON.parse(readFileSync(outFile, "utf8")) as Doc[];
const docFor = (e: Entry) => docs.find((d) => d.figmaNode.endsWith(`node-id=${e.node}`));

/** Text layers of the library components that have no text property (as drawn in Figma). */
const TEXT_LAYERS: Record<string, [string, string][]> = {
  Divider: [["Text", "or"]],
  Toast: [
    ["Text", "Prompt deleted"],
    ["Label", "Undo"],
  ],
  Toggle: [
    ["Logo", "Logo"],
    ["OFF", "OFF"],
  ],
  Pad: [["Flash", "Flash"]],
  "Hold to Confirm": [["BLACKOUT", "BLACKOUT"]],
  Segmented: [
    ["Label", "Mode"],
    ["Ambient", "Ambient"],
    ["React", "React"],
    ["Show", "Show"],
  ],
  "Scene List": [
    ["Label", "Scene"],
    ["Morning", "Morning"],
    ["Day", "Day"],
    ["LIVE", "LIVE"],
  ],
  "XY Pad": [["Label", "Focus point"]],
  Meter: [["Label", "Audio"]],
  Thumbstick: [["Label", "Pan / tilt"]],
  Label: [["Label", "FPS"]],
  "Button Grid": [["Label", "Cues"]],
  "Button Group": [["Label", "Layers"]],
  "Color Picker": [["Label", "Tint"]],
  "Cue List": [["Label", "CUES"]],
  "Tap Tempo": [["Label", "TEMPO"]],
  "Audio Gain": [["Label", "AUDIO IN"]],
  Crossfader: [["Label", "MIX A / B"]],
  "Media Queue": [["Label", "QUEUE"]],
  "Fader Bank Compact": [["Label", "LAYERS"]],
  Schedule: [["Label", "TODAY"]],
};

/** Runs a published template the way Figma does, against a stand-in for the selected instance. */
function run(doc: Doc, entry: Entry, props: Record<string, Prop>, name = entry.figma): Result {
  const get = (prop: string) => {
    if (!(prop in props)) throw new Error(`${entry.figma}: no Figma property "${prop}"`);
    return props[prop]!;
  };
  const instance = {
    type: "INSTANCE",
    name,
    getString: (p: string) => String(get(p)),
    getBoolean: (p: string) => get(p) === true || get(p) === "true",
    getEnum: (p: string, map: Record<string, unknown>) => {
      const v = String(get(p));
      if (!(v in map)) throw new Error(`${entry.figma}: ${p}=${v} is not mapped`);
      return map[v];
    },
    getSlot: (p: string) => {
      get(p);
      return "{null}";
    },
    getInstanceSwap: (p: string) => {
      const icon = registry.find((e) => e.figma === (get(p) as { icon: string }).icon)!;
      const iconDoc = docFor(icon);
      return {
        type: "INSTANCE",
        executeTemplate: () => (iconDoc ? run(iconDoc, icon, {}) : { metadata: undefined }),
      };
    },
    findLayers: (pick: (n: object) => boolean) =>
      (TEXT_LAYERS[entry.figma] ?? [])
        .map(([layer, textContent]) => ({ type: "TEXT", name: layer, textContent }))
        .filter(pick),
  };
  const code = (s: TemplateStringsArray, ...v: unknown[]) =>
    s.reduce((out, part, i) => out + part + (i < v.length ? String(v[i] ?? "") : ""), "");
  const g = globalThis as Record<string, unknown>;
  const figma = {
    selectedInstance: instance,
    code,
    get batch() {
      return g.__FIGMA_BATCH;
    },
  };
  const js = doc.template.replace(/export default/, "module.exports =");
  const mod = { exports: {} as Result };
  new Function("require", "module", js)(() => figma, mod);
  return mod.exports;
}

/** Every combination of variants and booleans. */
function combinations(props: Record<string, Prop> = {}): Record<string, Prop>[] {
  return Object.entries(props).reduce<Record<string, Prop>[]>(
    (all, [key, p]) => {
      const values: Prop[] = Array.isArray(p) ? p : typeof p === "boolean" ? [true, false] : [p];
      return all.flatMap((c) => values.map((v) => ({ ...c, [key]: v })));
    },
    [{}],
  );
}

const connected = registry.filter((e) => e.status === "connected");

describe("Code Connect", () => {
  it("connects every node of the registry exactly once, and nothing else", () => {
    const nodes = docs.map((d) => /node-id=([\d-]+)$/.exec(d.figmaNode)![1]);
    expect([...nodes].sort()).toEqual(connected.map((e) => e.node).sort());
  });

  it("inline parts name the file that draws them; Figma-only parts say why", () => {
    for (const e of registry) {
      if (e.status === "inline") expect(existsSync(path.join(root, e.code!)), e.figma).toBe(true);
      if (e.status === "figmaOnly") expect(e.why, e.figma).toBeTruthy();
    }
  });

  it("templates point at source files that exist and declare the component", () => {
    for (const d of docs) {
      const file = path.resolve(root, "../../..", d.source);
      expect(existsSync(file), `${d.component}: ${d.source}`).toBe(true);
      if (d.component !== "Panel") expect(readFileSync(file, "utf8")).toContain(d.component);
    }
  });

  it("no template file is left out of the registry", () => {
    const used = new Set(connected.map((e) => `${e.template}.figma.ts`));
    const files = readdirSync(path.join(root, "figma")).filter((f) => f.endsWith(".figma.ts"));
    expect(files.filter((f) => !used.has(f))).toEqual([]);
  });

  it("the Figma agent's guidelines only name components the library has", () => {
    const dir = path.join(root, "../../figma-guidelines");
    const names = new Set(registry.map((e) => e.figma));
    // Code spans that are Figma terms, frames or variable collections, not components.
    const other = /^(Theme|Base|Brand|Otakoyi|Active|Mode|Controls|Pult|Console)$/;
    const unknown = readdirSync(dir)
      .filter((f) => /^\d/.test(f))
      .flatMap((f) =>
        [...readFileSync(path.join(dir, f), "utf8").matchAll(/`([A-Z][A-Za-z]*(?: [A-Za-z]+)*)`/g)]
          .map((m) => m[1]!)
          .filter((n) => !names.has(n) && !other.test(n))
          .map((n) => `${f}: ${n}`),
      );
    expect(unknown).toEqual([]);
  });

  it("takes the control id from the layer name on a client page", () => {
    const fader = registry.find((e) => e.figma === "Fader")!;
    const [props] = combinations(fader.props);
    const named = run(docFor(fader)!, fader, props!, "master-brightness").example;
    expect(named).toContain('id: "master-brightness"');
    expect(run(docFor(fader)!, fader, props!).example).toContain('id: "intensity"');
  });

  it("every control and panel in a snippet is a valid config entry", () => {
    let checked = 0;
    for (const entry of connected) {
      for (const props of combinations(entry.props)) {
        const { example } = run(docFor(entry)!, entry, props);
        const hit = /(\w+)\.parse\((\{[\s\S]*?\n\s*\})\)/.exec(example);
        if (!hit) continue;
        const input = new Function(`return (${hit[2]});`)() as unknown;
        const name = hit[1]!.replace(/Config$/, "") as "Fader";
        const parsed = schema[name].safeParse(input);
        expect(parsed.error?.issues, `${entry.figma}: ${hit[2]}`).toBeUndefined();
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(50);
  });

  it("every snippet is type-checked code", async () => {
    const imports = new Map<string, Set<string>>();
    const free = new Set<string>();
    const blocks: string[] = [];
    for (const entry of connected) {
      const doc = docFor(entry)!;
      const seen = new Set<string>();
      for (const props of combinations(entry.props)) {
        const { example, imports: lines } = run(doc, entry, props);
        for (const line of lines) {
          const [, names, from] = /^import \{ (.+) \} from "(.+)"$/.exec(line)!;
          if (!imports.has(from!)) imports.set(from!, new Set());
          names!.split(", ").forEach((n) => imports.get(from!)!.add(n));
        }
        for (const [, id] of example.matchAll(/[=:]?\{([a-z]\w*)\}/gi)) free.add(id!);
        seen.add(example);
      }
      blocks.push(`  // ${entry.figma}\n${[...seen].map((s) => `  ${s},`).join("\n")}`);
    }
    const imported = new Set(
      [...imports.values()].flatMap((s) => [...s].map((n) => n.split(" as ").at(-1)!)),
    );
    const source = [
      "// Generated by code-connect.test.ts: every snippet Figma can show. Do not edit.",
      "/* eslint-disable */",
      ...[...imports]
        .sort()
        .map(
          ([from, names]) =>
            `import { ${[...names].sort().join(", ")} } from "${from === "@osc/ui" ? "../index" : from}";`,
        ),
      "",
      "// Placeholders the reader replaces with their own state and handlers.",
      ...[...free]
        .filter((n) => !imported.has(n) && n !== "null")
        .sort()
        .map((n) => `declare const ${n}: any;`),
      "",
      "export const snippets = () => [",
      ...blocks,
      "];",
      "",
    ].join("\n");
    await expect(source).toMatchFileSnapshot("./snippets.tsx");
  });
});
