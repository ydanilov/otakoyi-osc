import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { EDGES, ENTRY, NODES, edgesFrom, reachable, storyId } from "./flow";

/** Routes that are not part of the client's journey: the root redirect and the dev gallery. */
const NOT_JOURNEY = new Set(["_layout", "index", "gallery"]);
const routesDir = fileURLToPath(new URL("../../../../apps/mobile/src/app/", import.meta.url));
const appRoutes = readdirSync(routesDir)
  .filter((f) => f.endsWith(".tsx"))
  .map((f) => f.replace(/\.tsx$/, ""))
  .filter((r) => !NOT_JOURNEY.has(r));

describe("journey map", () => {
  it("has a node for every app route (a new route must be added to the map)", () => {
    const mapped = new Set(NODES.map((n) => n.route));
    expect(appRoutes.filter((r) => !mapped.has(r))).toEqual([]);
  });

  it("only names routes that exist", () => {
    expect(NODES.map((n) => n.route).filter((r) => !appRoutes.includes(r))).toEqual([]);
  });

  it("has unique ids, stories and map positions", () => {
    const uniq = (xs: string[]) => new Set(xs).size === xs.length;
    expect(uniq(NODES.map((n) => n.id))).toBe(true);
    expect(uniq(NODES.map(storyId))).toBe(true);
    expect(uniq(NODES.map((n) => n.at.join(",")))).toBe(true);
  });

  it("has edges between known nodes, one per trigger and source", () => {
    const ids = new Set(NODES.map((n) => n.id));
    for (const e of EDGES) {
      expect(ids.has(e.from), e.from).toBe(true);
      expect(ids.has(e.to), e.to).toBe(true);
    }
    const keys = EDGES.map((e) => `${e.from}:${e.trigger}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("reaches every screen from Connect", () => {
    const seen = reachable(ENTRY);
    expect(NODES.map((n) => n.id).filter((id) => !seen.has(id))).toEqual([]);
  });

  it("has a way out of every screen (no dead ends)", () => {
    expect(NODES.filter((n) => edgesFrom(n.id).length === 0).map((n) => n.id)).toEqual([]);
  });

  it("builds story ids the way Storybook does", () => {
    expect(storyId(NODES.find((n) => n.id === "loading-error")!)).toBe(
      "journey-screens--cant-connect",
    );
  });
});
