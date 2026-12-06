import { describe, expect, it } from "vitest";
import {
  blend,
  contrast,
  contrastMinimum,
  copyIssues,
  inPalette,
  isTitleCase,
  parseColor,
  targetSeverity,
  toHex,
  toSentenceCase,
} from "./rules";

const c = (s: string) => parseColor(s)!;

describe("colour", () => {
  it("parses computed and hex colours", () => {
    expect(c("rgb(255, 0, 10)")).toEqual({ r: 255, g: 0, b: 10, a: 1 });
    expect(c("rgba(0, 0, 0, 0.5)").a).toBe(0.5);
    expect(c("rgb(0 0 0 / 50%)").a).toBe(0.5);
    expect(toHex(c("#8dff2e"))).toBe("#8DFF2E");
    expect(toHex(c("#fff"))).toBe("#FFFFFF");
    expect(c("transparent").a).toBe(0);
    expect(parseColor("var(--x)")).toBeNull();
  });

  it("computes the WCAG contrast ratio", () => {
    expect(contrast(c("#000"), c("#fff"))).toBeCloseTo(21, 1);
    expect(contrast(c("#777"), c("#fff"))).toBeCloseTo(4.48, 2);
    expect(contrast(c("#fff"), c("#fff"))).toBe(1);
  });

  it("blends a translucent colour over its background", () => {
    expect(toHex(blend(c("rgba(255, 255, 255, 0.5)"), c("#000")))).toBe("#808080");
  });

  it("asks 3:1 of large text and 4.5:1 of the rest", () => {
    expect(contrastMinimum(14, 400)).toBe(4.5);
    expect(contrastMinimum(19, 700)).toBe(3);
    expect(contrastMinimum(24, 400)).toBe(3);
  });

  it("matches token colours ignoring alpha", () => {
    const palette = [c("#8DFF2E"), c("#0B0C0F")];
    expect(inPalette(c("rgba(141, 255, 46, 0.2)"), palette)).toBe(true);
    expect(inPalette(c("#8DFF30"), palette)).toBe(true);
    expect(inPalette(c("#FF00FF"), palette)).toBe(false);
  });
});

describe("hit targets", () => {
  it("fails under 24 pt, warns under 44 pt", () => {
    expect(targetSeverity(20, 44)).toBe("error");
    expect(targetSeverity(36, 36)).toBe("warn");
    expect(targetSeverity(44, 44)).toBeNull();
  });
});

describe("copy", () => {
  it("wants sentence case on controls, keeping acronyms and names", () => {
    expect(isTitleCase("Scan Pairing QR")).toBe(true);
    expect(isTitleCase("Enter address and PIN")).toBe(false);
    expect(isTitleCase("Try the demo")).toBe(false);
    expect(isTitleCase("OK")).toBe(false);
    expect(toSentenceCase("Show Pairing QR On Installation")).toBe(
      "Show pairing QR on installation",
    );
  });

  it("flags three dots, double spaces and placeholder text", () => {
    expect(copyIssues("Connecting...", null).map((i) => i.rule)).toEqual(["Ellipsis"]);
    expect(copyIssues("Connecting…", null)).toEqual([]);
    expect(copyIssues("Retry  now", null).map((i) => i.rule)).toEqual(["Spacing"]);
    expect(copyIssues("Lorem ipsum", null)[0]!.severity).toBe("error");
  });

  it("checks sentence case on buttons only (headings may be names)", () => {
    expect(copyIssues("Aurora Hall Lobby", "heading")).toEqual([]);
    expect(copyIssues("Send To Screen", "button").map((i) => i.rule)).toEqual(["Sentence case"]);
  });
});
