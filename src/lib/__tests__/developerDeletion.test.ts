import { describe, it, expect } from "vitest";
import { getDeleteEligibility } from "../developerDeletion";

const assignments = [{ developer_id: "dev-1" }];

describe("getDeleteEligibility", () => {
    it("is unverified when assignments failed to load", () => {
        expect(getDeleteEligibility("dev-2", [], "permission denied")).toBe("unverified");
    });

    it("stays unverified on error even if some records are present", () => {
        expect(getDeleteEligibility("dev-1", assignments, "timeout")).toBe("unverified");
    });

    it("is protected when the developer has assignments", () => {
        expect(getDeleteEligibility("dev-1", assignments, null)).toBe("protected");
    });

    it("is allowed only when loading succeeded and there are no assignments", () => {
        expect(getDeleteEligibility("dev-2", assignments, null)).toBe("allowed");
    });
});