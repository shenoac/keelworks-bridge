import { describe, expect, it } from "vitest";
import { deriveDeveloperAvailability } from "./developers";

describe("developer assignment availability", () => {
  it("treats a developer with multiple active assignments as unavailable", () => {
    const referenceDate = new Date(2026, 0, 15);

    expect(
      deriveDeveloperAvailability(
        [{ end_date: null }, { end_date: "2026-02-01" }],
        referenceDate
      )
    ).toBe("unavailable");
  });
});
