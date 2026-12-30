import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const mockSupabase = vi.hoisted(() => ({
  auth: { getSession: vi.fn() },
  from: vi.fn(),
}));

vi.mock("@/lib/supabaseClient", () => ({ supabase: mockSupabase }));

import Home from "../page";

function project(id: string, status: string) {
  return { id, name: `Project ${id}`, summary: null, status, rag_status: "green", tech_stack: null, created_at: "2026-12-01" };
}

function mockProjects(projects: ReturnType<typeof project>[]) {
  mockSupabase.from.mockReturnValue({
    select: () => ({ order: () => Promise.resolve({ data: projects, error: null }) }),
  });
}

async function countFor(label: string) {
  const summary = await screen.findByRole("region", { name: "Projects by lifecycle status" });
  const term = within(summary).getByText(label);
  return term.nextElementSibling?.textContent;
}

describe("Projects page lifecycle summary", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSupabase.auth.getSession.mockResolvedValue({ data: { session: { access_token: "token" } } });
    vi.stubGlobal("fetch", vi.fn());
    vi.spyOn(window, "confirm").mockReturnValue(true);
  });

  it("shows zeros when there are no projects", async () => {
    mockProjects([]);
    vi.mocked(fetch).mockResolvedValue(new Response(JSON.stringify({ isAdmin: false })));
    render(<Home />);

    await screen.findByText("No projects found.");
    expect(await countFor("discovery")).toBe("0");
    expect(await countFor("delivery")).toBe("0");
    expect(await countFor("complete")).toBe("0");
  });

  it("counts loaded projects and updates after a delete", async () => {
    mockProjects([project("1", "discovery"), project("2", "delivery"), project("3", "delivery"), project("4", "complete")]);
    vi.mocked(fetch).mockImplementation(async (_url, init) =>
      init?.method === "DELETE" ? new Response("{}") : new Response(JSON.stringify({ isAdmin: true }))
    );
    render(<Home />);

    await screen.findByText("Project 2");
    expect(await countFor("discovery")).toBe("1");
    expect(await countFor("delivery")).toBe("2");
    expect(await countFor("complete")).toBe("1");

    const row = screen.getByText("Project 2").closest("tr")!;
    await userEvent.click(await within(row).findByRole("button", { name: "Delete" }));

    await waitFor(() => expect(screen.queryByText("Project 2")).not.toBeInTheDocument());
    expect(await countFor("delivery")).toBe("1");
    expect(await countFor("discovery")).toBe("1");
  });
  it("updates counts after adding a project", async () => {
    mockProjects([project("1", "discovery")]);
    vi.mocked(fetch).mockImplementation(async (_url, init) =>
      init?.method === "POST" ? new Response("{}") : new Response(JSON.stringify({ isAdmin: true }))
    );
    render(<Home />);

    await screen.findByText("Project 1");
    expect(await countFor("complete")).toBe("0");

    mockProjects([project("1", "discovery"), project("2", "complete")]);
    await userEvent.type(await screen.findByLabelText("Project name"), "Project 2");
    await userEvent.selectOptions(screen.getByLabelText("Project status"), "complete");
    await userEvent.click(screen.getByRole("button", { name: "Add project" }));

    await screen.findByText("Project 2");
    expect(await countFor("complete")).toBe("1");
    expect(await countFor("discovery")).toBe("1");
  });
});
