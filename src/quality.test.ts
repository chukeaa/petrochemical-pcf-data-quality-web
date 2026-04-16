import { describe, expect, it } from "vitest";
import { analyzeQuality } from "./quality";
import { demoDataset } from "./data";

describe("quality engine", () => {
  it("finds multiple issues in the demo dataset", () => {
    const result = analyzeQuality(demoDataset);
    expect(result.issues.length).toBeGreaterThanOrEqual(7);
    expect(result.score.grade).toBe("D");
  });
});
