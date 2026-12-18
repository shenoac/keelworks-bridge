import { describe, it, expect } from "vitest";
import { matchesStatusAndMembership } from "../developers";

const today = new Date(2026, 5, 15);

const activeAvailable = { status: "available", left_at: null };
const activeUnavailable = { status: "unavailable", left_at: null };
const formerAvailable = { status: "available", left_at: "2026-06-01" };
const leavingSoon = { status: "available", left_at: "2026-07-01" };

describe("matchesStatusAndMembership", () => {
  it("matches an active available developer under Available", () => {
    expect(matchesStatusAndMembership(activeAvailable, "available", "active", today)).toBe(true);
    expect(matchesStatusAndMembership(activeAvailable, "available", "all", today)).toBe(true);
    expect(matchesStatusAndMembership(activeAvailable, "available", "former", today)).toBe(false);
  });

  it("matches an active unavailable developer only under Unavailable", () => {
    expect(matchesStatusAndMembership(activeUnavailable, "available", "all", today)).toBe(false);
    expect(matchesStatusAndMembership(activeUnavailable, "unavailable", "all", today)).toBe(true);
  });

  it.each(["active", "former", "all"] as const)(
    "never matches a former member under Available (membership: %s)",
    (membership) => {
      expect(matchesStatusAndMembership(formerAvailable, "available", membership, today)).toBe(false);
    }
  );

  it("ignores casing and whitespace when excluding former members", () => {
    const developer = { ...formerAvailable, status: " Available " };
    expect(matchesStatusAndMembership(developer, " Available ", "all", today)).toBe(false);
  });

  it("keeps former members discoverable through the Membership filter", () => {
    expect(matchesStatusAndMembership(formerAvailable, "all", "former", today)).toBe(true);
    expect(matchesStatusAndMembership(formerAvailable, "all", "all", today)).toBe(true);
    expect(matchesStatusAndMembership(formerAvailable, "all", "active", today)).toBe(false);
  });

  it("treats a developer with a future leave date as active", () => {
    expect(matchesStatusAndMembership(leavingSoon, "available", "active", today)).toBe(true);
    expect(matchesStatusAndMembership(leavingSoon, "available", "all", today)).toBe(true);
  });
});
