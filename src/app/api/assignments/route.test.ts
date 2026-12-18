import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const mockState = vi.hoisted(() => ({
  user: null as { email?: string } | null,
  assignment: null as { id: string; start_date: string | null; end_date: string | null } | null,
  updateResult: null as { id: string; end_date: string } | null,
}));

vi.mock("@supabase/supabase-js", () => ({
  createClient: vi.fn((_url: string, key: string) => {
    if (key === "public") {
      return {
        auth: {
          getUser: vi.fn(async () => ({ data: { user: mockState.user } })),
        },
      };
    }

    return {
      from: vi.fn(() => {
        let operation = "";
        const chain = {
          select: vi.fn(() => {
            if (!operation) operation = "select";
            return chain;
          }),
          update: vi.fn(() => {
            operation = "update";
            return chain;
          }),
          eq: vi.fn(() => chain),
          is: vi.fn(() => chain),
          maybeSingle: vi.fn(async () =>
            operation === "update"
              ? { data: mockState.updateResult, error: null }
              : { data: mockState.assignment, error: null }
          ),
        };
        return chain;
      }),
    };
  }),
}));

let PATCH: (request: Request) => Promise<Response>;

beforeAll(async () => {
  process.env.ADMIN_EMAIL = "admin@example.com";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "public";
  process.env.SUPABASE_SERVICE_ROLE_KEY = "service";
  vi.resetModules();
  ({ PATCH } = await import("./route"));
});

beforeEach(() => {
  mockState.user = { email: "admin@example.com" };
  mockState.assignment = {
    id: "assignment-1",
    start_date: "2026-01-01",
    end_date: null,
  };
  mockState.updateResult = { id: "assignment-1", end_date: "2099-12-31" };
});

function patchRequest(body: unknown) {
  return new Request("http://localhost/api/assignments", {
    method: "PATCH",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer token",
    },
    body: JSON.stringify(body),
  });
}

describe("PATCH /api/assignments", () => {
  it("requires admin authorization", async () => {
    mockState.user = null;

    const response = await PATCH(patchRequest({ id: "assignment-1", end_date: "2099-12-31" }));

    expect(response.status).toBe(403);
  });

  it("rejects invalid end dates", async () => {
    const response = await PATCH(patchRequest({ id: "assignment-1", end_date: "2026-02-30" }));

    expect(response.status).toBe(400);
    await expect(response.json()).resolves.toEqual({ error: "End date must be a valid date" });
  });

  it("rejects assignments that have already ended", async () => {
    mockState.assignment = {
      id: "assignment-1",
      start_date: "2020-01-01",
      end_date: "2020-12-31",
    };

    const response = await PATCH(patchRequest({ id: "assignment-1", end_date: "2099-12-31" }));

    expect(response.status).toBe(409);
  });

  it("allows a future end date", async () => {
    const response = await PATCH(patchRequest({ id: "assignment-1", end_date: "2099-12-31" }));

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      id: "assignment-1",
      end_date: "2099-12-31",
    });
  });
});
