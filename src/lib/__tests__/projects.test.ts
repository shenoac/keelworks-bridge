import { describe, it, expect } from "vitest";
import { countProjectsByLifecycle } from "../projects";

describe("countProjectsByLifecycle", () => {
  it("returns zeros when there are no projects", () => {
    expect(countProjectsByLifecycle([])).toEqual({ discovery: 0, delivery: 0, complete: 0 });
  });

  it("counts each lifecycle status", () => {
    const projects = [
      { status: "discovery" },
      { status: "delivery" },
      { status: "delivery" },
      { status: "complete" },
      { status: "complete" },
      { status: "complete" },
    ];
    expect(countProjectsByLifecycle(projects)).toEqual({ discovery: 1, delivery: 2, complete: 3 });
  });

  it("ignores casing and whitespace", () => {
    expect(countProjectsByLifecycle([{ status: " Delivery " }, { status: "COMPLETE" }])).toEqual({
      discovery: 0,
      delivery: 1,
      complete: 1,
    });
  });

  it("skips unknown or missing statuses", () => {
    expect(countProjectsByLifecycle([{ status: "archived" }, { status: "" }, { status: null }])).toEqual({
      discovery: 0,
      delivery: 0,
      complete: 0,
    });
  });
});
