# 022 — Code Connect for the design system

**Status:** Accepted · 2026-12-30

## Context

Agents build screens from Figma frames (ADR-014). Without a link between a Figma component and its
code they see generated styles and guess the component, its props and its import. The mapping existed
only as a table in `docs/figma.md`, which nothing checked.

## Decision

- Every component on the Components and Patterns pages is listed in
  `design-system/packages/ui/figma/components.json` as `connected` (has a Code Connect template),
  `inline` (drawn inside another component) or `figmaOnly` (no code, with the reason).
- Templates are `figma/<name>.figma.ts`; the icons share one batch template. `figma/lib.ts` holds the
  helpers.
- **A pult control shows its config entry**, inside `<Schema>Config.parse({ … })`: pults are config,
  not code. The control id comes from the layer name on a client page. The address in the snippet is a
  placeholder; the real one is the OSC annotation, which Code Connect cannot read. Panel patterns show
  a `Panel` entry.
- `src/figma/code-connect.test.ts` runs every template for every combination of Figma variants,
  parses the configs with the schema and writes all snippets to `src/figma/snippets.tsx`, which
  `pnpm typecheck` checks. A renamed prop or schema field therefore fails `pnpm verify`.
- Publishing is a manual workflow. The Professional plan allows one active library and framework per
  team, and the studio site publishes to the same team; an admin chooses the active one in Figma.

## Consequences

- A new or renamed Figma component needs a registry entry and, if it has code, a template.
- The library must be active before publishing: Figma refuses the upload while another one is, and
  the workflow then fails. Connections published earlier are kept but not shown in Dev Mode or
  returned by the Figma MCP server. The templates stay checked either way.
