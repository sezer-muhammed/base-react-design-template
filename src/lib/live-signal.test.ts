import { describe, expect, it } from "vitest";
import { formatAgo, smoothPath } from "./live-signal";

describe("formatAgo", () => {
  it("says just now before a second has passed or before the first measure", () => {
    expect(formatAgo(null)).toBe("updated just now");
    expect(formatAgo(0)).toBe("updated just now");
  });
  it("counts seconds, then minutes, then hours", () => {
    expect(formatAgo(2)).toBe("updated 2 s ago");
    expect(formatAgo(59)).toBe("updated 59 s ago");
    expect(formatAgo(60)).toBe("updated 1 min ago");
    expect(formatAgo(3600 * 3 + 5)).toBe("updated 3 h ago");
  });
});

describe("smoothPath", () => {
  it("is empty for no points and a move for one", () => {
    expect(smoothPath([])).toBe("");
    expect(smoothPath([[1, 2]])).toBe("M1.0 2.0");
  });
  it("joins points with flat-tangent cubic curves through every point", () => {
    expect(smoothPath([[0, 10], [10, 20]])).toBe("M0.0 10.0 C5.0 10.0 5.0 20.0 10.0 20.0");
  });
});
