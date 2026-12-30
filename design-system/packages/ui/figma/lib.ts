/**
 * Helpers shared by the Code Connect templates. Bundled into each template when it is published;
 * they run inside Figma, so only the template API and plain JS are available here.
 */
import figma from "figma";

export const node = figma.selectedInstance;

/** Text of the first text layer with this name (layers without a component property). */
export function layerText(name: string): string | undefined {
  const [hit] = node.findLayers((n) => n.type === "TEXT" && n.name === name);
  return hit && hit.type === "TEXT" ? hit.textContent : undefined;
}

/** Text of every text layer of the instance, in order. */
export function layerTexts(): string[] {
  return node
    .findLayers((n) => n.type === "TEXT")
    .map((n) => (n.type === "TEXT" ? n.textContent : ""))
    .filter(Boolean);
}

/** A string as a JSX attribute value: "text", or {"te\"xt"} when it needs escaping. */
export function attr(text: string): string {
  return /["\\\n]/.test(text) ? `{${JSON.stringify(text)}}` : `"${text}"`;
}

/** Text as JSX children. */
export function children(text: string): string {
  return /[{}<>\n]/.test(text) ? `{${JSON.stringify(text)}}` : text;
}

/** ` name` when the condition holds — a bare boolean prop. */
export const flag = (name: string, on: unknown): string => (on ? ` ${name}` : "");

/**
 * Control id for the config. On a client page the layer name of an instance is its control id
 * (docs/figma.md); anywhere else the id is made from the label.
 */
export function controlId(label: string, fallback: string): string {
  if (/^[a-z0-9][a-z0-9_-]*$/.test(node.name)) return node.name;
  return (
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || fallback
  );
}

/** Code name of the icon in an instance-swap property, e.g. "GearSixIcon"; undefined if not in code. */
export function iconName(prop: string): string | undefined {
  const icon = node.getInstanceSwap(prop);
  if (!icon || icon.type !== "INSTANCE") return undefined;
  const name = icon.executeTemplate().metadata?.props?.icon;
  return typeof name === "string" ? name : undefined;
}

/** `import { A, B } from "@osc/ui"` without the names that are missing. */
export const ui = (...names: (string | undefined)[]): string =>
  `import { ${names.filter(Boolean).join(", ")} } from "@osc/ui"`;

/**
 * A pult control: the component with its config entry. Pults are config, not code (ADR-014): on a
 * client page the object inside parse() is what belongs in the installation config.
 */
export function control(opts: {
  component: string;
  /** Export of `@osc/schema`; imported as `<schema>Config`. */
  schema: string;
  type: string;
  label: string;
  /** Extra config lines, already formatted as `key: value`. */
  config?: (string | false | undefined)[];
  /** Meter and Label listen on `feedback` instead of sending on `address`. */
  addressKey?: "address" | "feedback" | null;
  disabled?: boolean;
}) {
  const { component, schema, type, label, config = [], addressKey = "address", disabled } = opts;
  const id = controlId(label, type);
  const lines = [
    `type: "${type}"`,
    `id: "${id}"`,
    label && `label: ${JSON.stringify(label)}`,
    addressKey && `${addressKey}: "/${id}" /* the real address is in the OSC annotation */`,
    ...config,
  ].filter(Boolean);
  return {
    example: figma.code`<${component}
  control={${schema}Config.parse({
    ${lines.join(",\n    ")},
  })}
  value={value}
  onChange={onChange}${flag("disabled", disabled)}
/>`,
    imports: [
      `import { ${component} } from "@osc/ui"`,
      `import { ${schema} as ${schema}Config } from "@osc/schema"`,
    ],
    id: component,
    metadata: { nestable: true },
  };
}

/** A Console Panel pattern: an entry of the page's `panels` in the config (ADR-014). */
export function panel(pattern: string, title?: string) {
  const id = controlId(title ?? "", pattern.toLowerCase());
  return {
    example: figma.code`Panel.parse({
  id: "${id}",${title ? `\n  title: ${JSON.stringify(title)},` : ""}
  pattern: "${pattern}",
  controls: ["control-1", "control-2"], // ids of the controls inside, in order
})`,
    imports: ['import { Panel } from "@osc/schema"'],
    id: `Panel-${pattern}`,
    metadata: { nestable: true },
  };
}
